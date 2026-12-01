const fs = require("fs");
const path = require("path");
const User = require("../models/User");
const KTMaterial = require("../models/KTMaterial");

const uploadsDirectory = path.resolve(__dirname, "..", "uploads");
const contentTypesByExtension = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx":
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

const removeStoredFiles = async (storedNames) => {
  for (const storedName of storedNames) {
    const filePath = path.resolve(uploadsDirectory, storedName);
    if (path.dirname(filePath) !== uploadsDirectory) {
      throw new Error("Invalid stored KT material file path.");
    }

    try {
      await fs.promises.unlink(filePath);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
};

const removeUploadedFiles = async (files = []) => {
  await removeStoredFiles(files.map((file) => file.filename));
};

const getManager = async (email) => {
  if (typeof email !== "string" || !email.trim()) return null;
  return User.findOne({
    email: email.trim().toLowerCase(),
    role: "manager",
  }).select("email fullName");
};

const parseAssignedEmails = (value) => {
  let emails = value;
  if (typeof emails === "string") {
    try {
      emails = JSON.parse(emails);
    } catch {
      throw new Error("Assigned interns must be a valid list.");
    }
  }

  if (!Array.isArray(emails)) {
    throw new Error("Assigned interns must be a list.");
  }

  return [...new Set(
    emails
      .filter((email) => typeof email === "string")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean)
  )];
};

const getAssignedInterns = async (manager, value) => {
  const emails = parseAssignedEmails(value);
  if (!emails.length) return [];

  const interns = await User.find({
    role: "intern",
    email: { $in: emails },
    manager: manager.fullName,
  }).select("email fullName");

  if (interns.length !== emails.length) {
    throw new Error("One or more selected interns are not assigned to this manager.");
  }

  return interns.map((intern) => ({
    email: intern.email,
    fullName: intern.fullName,
  }));
};

const getManagerMaterial = async (materialId, managerEmail) => {
  const manager = await getManager(managerEmail);
  if (!manager) return { manager: null, material: null };

  const material = await KTMaterial.findOne({
    _id: materialId,
    createdByEmail: manager.email,
  });
  return { manager, material };
};

const listKMaterials = async (req, res) => {
  try {
    const manager = await getManager(req.query.managerEmail);
    if (!manager) {
      return res.status(403).json({ message: "A valid manager account is required." });
    }

    const materials = await KTMaterial.find({
      createdByEmail: manager.email,
    }).sort({ createdAt: -1 });

    return res.status(200).json(materials);
  } catch (error) {
    console.error("Could not load KT materials:", error);
    return res.status(500).json({ message: "Could not load KT materials." });
  }
};

const listInternKTMaterials = async (req, res) => {
  try {
    const email = req.query.email;
    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({ message: "An intern email is required." });
    }

    const intern = await User.findOne({
      email: email.trim().toLowerCase(),
      role: "intern",
    }).select("email");
    if (!intern) {
      return res.status(403).json({ message: "A valid intern account is required." });
    }

    const materials = await KTMaterial.find({
      "assignedInterns.email": intern.email,
    }).sort({ createdAt: -1 });

    return res.status(200).json(materials);
  } catch (error) {
    console.error("Could not load intern KT materials:", error);
    return res.status(500).json({ message: "Could not load KT materials." });
  }
};

const getKTMaterialFile = async (req, res) => {
  try {
    const material = await KTMaterial.findById(req.params.id).select("files");
    const file = material?.files.find(
      (item) => item.storedName === req.params.storedName
    );
    if (!file) {
      return res.status(404).json({ message: "KT material file not found." });
    }

    const filePath = path.resolve(uploadsDirectory, file.storedName);
    if (path.dirname(filePath) !== uploadsDirectory) {
      return res.status(400).json({ message: "Invalid KT material file path." });
    }

    const extension = path.extname(file.originalName).toLowerCase();
    const isPdf = extension === ".pdf";
    const contentType =
      contentTypesByExtension[extension] ||
      file.mimetype ||
      "application/octet-stream";
    const disposition = isPdf ? "inline" : "attachment";
    return res.sendFile(
      filePath,
      {
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
          "X-Content-Type-Options": "nosniff",
        },
      },
      (error) => {
        if (!error) return;
        console.error("Could not send KT material file:", error);
        if (!res.headersSent) {
          res
            .status(error.statusCode || 500)
            .json({ message: "Could not open KT material file." });
        }
      }
    );
  } catch (error) {
    console.error("Could not open KT material file:", error);
    return res.status(500).json({ message: "Could not open KT material file." });
  }
};

const createKTMaterial = async (req, res) => {
  try {
    const manager = await getManager(req.body.managerEmail);
    if (!manager) {
      await removeUploadedFiles(req.files);
      return res.status(403).json({ message: "A valid manager account is required." });
    }

    const title = req.body.title?.trim();
    const topic = req.body.topic?.trim();
    if (!title || !topic) {
      await removeUploadedFiles(req.files);
      return res.status(400).json({ message: "Title and technology/topic are required." });
    }

    const assignedInterns = await getAssignedInterns(
      manager,
      req.body.assignedInternEmails
    );
    const files = (req.files || []).map((file) => ({
      storedName: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
    }));

    const material = await KTMaterial.create({
      title,
      description: req.body.description?.trim() || "",
      topic,
      files,
      assignedInterns,
      createdByEmail: manager.email,
      createdByName: manager.fullName,
    });

    return res.status(201).json(material);
  } catch (error) {
    await removeUploadedFiles(req.files);
    if (error.message.toLocaleLowerCase().includes("intern")) {
      return res.status(400).json({ message: error.message });
    }
    console.error("Could not create KT material:", error);
    return res.status(500).json({ message: "Could not create KT material." });
  }
};

const updateKTMaterial = async (req, res) => {
  let materialSaved = false;

  try {
    const { manager, material } = await getManagerMaterial(
      req.params.id,
      req.body.managerEmail
    );
    if (!manager || !material) {
      await removeUploadedFiles(req.files);
      return res.status(404).json({ message: "KT material not found." });
    }

    let keptStoredNames;
    try {
      keptStoredNames = JSON.parse(req.body.keptStoredNames || "[]");
    } catch {
      await removeUploadedFiles(req.files);
      return res.status(400).json({ message: "Retained files list is invalid." });
    }
    if (
      !Array.isArray(keptStoredNames) ||
      keptStoredNames.some(
        (name) =>
          typeof name !== "string" ||
          !material.files.some((file) => file.storedName === name)
      )
    ) {
      await removeUploadedFiles(req.files);
      return res.status(400).json({ message: "Retained files list is invalid." });
    }

    const title = req.body.title?.trim();
    const topic = req.body.topic?.trim();
    if (!title || !topic) {
      await removeUploadedFiles(req.files);
      return res.status(400).json({ message: "Title and technology/topic are required." });
    }

    const assignedInterns = await getAssignedInterns(
      manager,
      req.body.assignedInternEmails
    );
    const previousFiles = material.files;
    const nextFiles = [
      ...previousFiles.filter((file) => keptStoredNames.includes(file.storedName)),
      ...(req.files || []).map((file) => ({
        storedName: file.filename,
        originalName: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
      })),
    ];

    material.title = title;
    material.description = req.body.description?.trim() || "";
    material.topic = topic;
    material.assignedInterns = assignedInterns;
    material.files = nextFiles;
    await material.save();
    materialSaved = true;

    const removedNames = previousFiles
      .filter((file) => !keptStoredNames.includes(file.storedName))
      .map((file) => file.storedName);
    await removeStoredFiles(removedNames);

    return res.status(200).json(material);
  } catch (error) {
    if (!materialSaved) await removeUploadedFiles(req.files);
    if (error.message.toLocaleLowerCase().includes("intern")) {
      return res.status(400).json({ message: error.message });
    }
    console.error("Could not update KT material:", error);
    return res.status(500).json({ message: "Could not update KT material." });
  }
};

const deleteKTMaterial = async (req, res) => {
  try {
    const { manager, material } = await getManagerMaterial(
      req.params.id,
      req.body.managerEmail
    );
    if (!manager || !material) {
      return res.status(404).json({ message: "KT material not found." });
    }

    const storedNames = material.files.map((file) => file.storedName);
    await material.deleteOne();
    await removeStoredFiles(storedNames);
    return res.status(200).json({ message: "KT material deleted." });
  } catch (error) {
    console.error("Could not delete KT material:", error);
    return res.status(500).json({ message: "Could not delete KT material." });
  }
};

module.exports = {
  listKMaterials,
  listInternKTMaterials,
  getKTMaterialFile,
  createKTMaterial,
  updateKTMaterial,
  deleteKTMaterial,
};
