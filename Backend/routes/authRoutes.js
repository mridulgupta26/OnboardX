const express = require("express");
const router = express.Router();
const upload = require("../config/multer");
const ktMaterialUpload = require("../config/ktMaterialUpload");
const authMiddleware = require("../middleware/authMiddleware");
const Asset = require("../models/Asset");
const Project = require("../models/Project");


const {
  listKMaterials,
  listInternKTMaterials,
  getKTMaterialFile,
  createKTMaterial,
  updateKTMaterial,
  deleteKTMaterial,
} = require("../controllers/ktMaterialsController");
const ktMaterialFilesUpload = ktMaterialUpload.array("files");

const handleKTMaterialFilesUpload = (req, res, next) => {
  ktMaterialFilesUpload(req, res, (error) => {
    if (error) {
      return res.status(400).json({ message: error.message });
    }

    return next();
  });
};

const {
  registerUser,
  loginUser,
  verifyOtp,
  forgotPassword,
  resendOtp,
  resetPassword,
  getProfile,
  updateProfile,
  uploadDocument,
   verifyDocument, 
  deleteDocument,
  uploadProfilePic,
  completeGrowthGoal,
  getAllInterns,
  getAllUsers,
  assignTask,
  updateTask,
 deleteTask,
updateDocumentStatus,
getAllAssets,
  addAsset,
  returnAsset,
  getAccessManagement,
updateAccessManagement,
assignManager,
assignLearningPath,
updateLearningPathSuggestion,
renameLearningPath,
deleteLearningPath,
 createShadow,
 getAllShadows,
 getInternShadowTasks,
 createProject,
getProjects,
deleteProject,
} = require("../controllers/authController");




router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/verify-otp", verifyOtp);
router.post("/resend-otp", resendOtp);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

router.get("/profile/:email", getProfile);
router.get("/interns", getAllInterns);
router.get("/all-users", getAllUsers);

router.put("/profile/:email", updateProfile);

router.post(
  "/upload-document/:email/:documentType",
  upload.single("document"),
  uploadDocument
);

router.delete(
  "/delete-document/:email/:documentType",
  deleteDocument
);


router.post(
  "/upload-profile-pic/:email",
  upload.single("profilePic"),
  uploadProfilePic
);

router.post("/assign-task", assignTask);

router.post(
  "/assign-learning-path",
  assignLearningPath
);
router.put(
  "/learning-path-suggestion",
  updateLearningPathSuggestion
);

router.put(
  "/update-task/:email/:taskId",
  updateTask
);

router.delete(
  "/delete-task/:email/:taskId",
  deleteTask
);


router.put(
"/growth-goals/:email/:goalId/complete",
completeGrowthGoal
);

router.put(
  "/verify-document/:userId/:documentType",
  verifyDocument
);

router.put(
  "/document-status/:email/:documentType",
  updateDocumentStatus
);

router.get("/assets", getAllAssets);
router.post("/assets", addAsset);
router.get("/assets", getAllAssets);

router.put("/assets/:id", returnAsset);
router.get(
  "/access/:email",
  getAccessManagement
);

router.put(
  "/access/:email",
  updateAccessManagement
);

router.put(
  "/assign-manager/:id",
  assignManager
);

router.put(
  "/rename-learning-path",
  renameLearningPath
);

router.delete(
  "/delete-learning-path",
  deleteLearningPath
);

router.get("/kt-materials", listKMaterials);
router.get("/intern/kt-materials", listInternKTMaterials);
router.get(
  "/kt-materials/:id/files/:storedName",
  getKTMaterialFile
);
router.post(
  "/kt-materials",
  handleKTMaterialFilesUpload,
  createKTMaterial
);
router.put(
  "/kt-materials/:id",
  handleKTMaterialFilesUpload,
  updateKTMaterial
);
router.delete("/kt-materials/:id", deleteKTMaterial);

router.post("/shadow", createShadow);

router.get("/shadow/intern/:email", getInternShadowTasks);
router.get("/shadow", getAllShadows);

router.post("/projects", createProject);

router.get("/projects", getProjects);

router.delete("/projects/:id", deleteProject);

module.exports = router;
