import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import Documents from "./Documents";
import Profile from "./Profile";
import "./EmployeeDashboard.css";

import DocumentVerification from "./DocumentVerification";



const modules = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: "grid",
    path: "/manager-dashboard",
  },

  {
    id: "interns",
    label: "My Interns",
    icon: "person",
    path: "/manager-dashboard/interns",
  },

  {
    id: "learning",
    label: "Learning Paths",
    icon: "file",
    path: "/manager-dashboard/learning",
  },

  {
    id: "ktmaterials",
    label: "KT Materials",
    icon: "file",
    path: "/manager-dashboard/kt-materials",
  },

  {
    id: "shadowtasks",
    label: "Shadow Tasks",
    icon: "check",
    path: "/manager-dashboard/shadow-tasks",
  },

  {
    id: "projects",
    label: "Project Allocation",
    icon: "person",
    path: "/manager-dashboard/projects",
  },

  {
    id: "settings",
    label: "Settings",
    icon: "settings",
    path: "/manager-dashboard/settings",
  },
];

const tasks = [
  {
    name: "Complete your profile",
    category: "PERSONAL DETAILS",
    due: "Today",
    done: false,
  },
  {
    name: "Submit Required Documents",
    category: "DOCUMENTS",
    due: "Today",
    done: false,
  },
  {
    name: "Explore Your Workspace ",
    category: "GETTING STARTED",
    due: "Oct 12",
    done: true,
  },
];

function InternProgressTooltip({ active, payload }) {
  const intern = payload?.[0]?.payload;

  if (!active || !intern) return null;

  return (
    <div className="intern-progress-tooltip">
      <strong>{intern.name}</strong>
      <span>Uploaded Documents <b>{intern.uploadedDocs}</b></span>
      <span>Verified Documents <b>{intern.verifiedDocs}</b></span>
      <span>Completed Tasks <b>{intern.completedTasks}</b></span>
      <span>Progress <b>{intern.progress}%</b></span>
    </div>
  );
}

const iconPaths = {
 grid: (
  <>
    <path d="M4 4h6v6H4z" />
    <path d="M14 4h6v6h-6z" />
    <path d="M4 14h6v6H4z" />
    <path d="M14 14h6v6h-6z" />
  </>
),
  person: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.5-3.5 2.8-5.5 7-5.5s6.5 2 7 5.5" />
    </>
  ),
  file: (
    <>
      <path d="M7 3.5h7l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20V5a1.5 1.5 0 0 1 1-1.5Z" />
      <path d="M14 4v4h4M9 13h6m-6 3.5h6" />
    </>
  ),
  check: (
    <>
      <path d="m5 12 4 4L19 6" />
      <path d="M20 12a8 8 0 1 1-4.7-7.3" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="m19.4 15 .1.1 1.1.9-1.4 2.4-1.4-.5a7.4 7.4 0 0 1-1.7 1l-.2 1.5h-2.8l-.2-1.5a7.4 7.4 0 0 1-1.7-1l-1.4.5-1.4-2.4 1.1-.9A7.2 7.2 0 0 1 7.3 13l-1.4-.7.8-2.7 1.5.1a7.5 7.5 0 0 1 1.3-1.5l-.2-1.5 2.7-.9.8 1.3a7.4 7.4 0 0 1 2 0l.8-1.3 2.7.9-.2 1.5a7.5 7.5 0 0 1 1.3 1.5l1.5-.1.8 2.7-1.4.7a7.2 7.2 0 0 1-.4 2Z" />
    </>
  ),
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  bell: (
    <>
      <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0" />
    </>
  ),
};

function Icon({ name, size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconPaths[name]}
    </svg>
  );
}

function DashboardHome({ role, user, profilePic, selectedAvatar, onNavigate }) {
  const [interns, setInterns] = useState([]);
  const [allocationCounts, setAllocationCounts] = useState({
    ktMaterials: 0,
    projects: 0,
    learningPaths: 0,
    shadowTasks: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const totalInterns = interns.length;
  const allocationTotal = totalInterns * 4;
  const completedAllocations = Object.values(allocationCounts).reduce(
    (total, count) => total + count,
    0
  );
  const allocationProgress =
    allocationTotal > 0
      ? Math.round((completedAllocations / allocationTotal) * 100)
      : 0;

  useEffect(() => {
    let cancelled = false;
    const managerEmail = user?.email?.trim().toLowerCase();
    const managerName = user?.fullName?.trim();

    const loadManagerOverview = async () => {
      if (!managerEmail || !managerName) {
        setErrorMessage("Manager account information is unavailable.");
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setErrorMessage("");
      try {
        const [
          internsResponse,
          materialsResponse,
          projectsResponse,
          shadowsResponse,
        ] = await Promise.all([
          axios.get("http://localhost:5000/api/auth/interns"),
          axios.get("http://localhost:5000/api/auth/kt-materials", {
            params: { managerEmail },
          }),
          axios.get("http://localhost:5000/api/auth/projects"),
          axios.get("http://localhost:5000/api/auth/shadow"),
        ]);
        const allInterns = internsResponse.data;
        const materials = materialsResponse.data;
        const allProjects = projectsResponse.data;
        const shadows = shadowsResponse.data?.data;

        if (
          !Array.isArray(allInterns) ||
          !Array.isArray(materials) ||
          !Array.isArray(allProjects) ||
          !Array.isArray(shadows)
        ) {
          throw new Error("The server returned invalid manager dashboard data.");
        }

        const managerInterns = allInterns.filter(
          (intern) => intern.manager === managerName
        );
        const internEmails = new Set(
          managerInterns.map((intern) => intern.email?.trim().toLowerCase())
        );
        const internIds = new Set(managerInterns.map((intern) => intern._id));
        const ktInternEmails = new Set(
          materials.flatMap((material) =>
            (material.assignedInterns || [])
              .map((intern) => intern.email?.trim().toLowerCase())
              .filter((email) => internEmails.has(email))
          )
        );
        const assignedProjects = allProjects.filter((project) => {
          const assignedEmail = project.assignedIntern?.trim().toLowerCase();
          const projectManagerEmail =
            project.managerEmail?.trim().toLowerCase();
          return (
            internEmails.has(assignedEmail) &&
            (!projectManagerEmail || projectManagerEmail === managerEmail)
          );
        });
        const projectsInternEmails = new Set(
          assignedProjects.map((project) =>
            project.assignedIntern?.trim().toLowerCase()
          )
        );
        const learningPathInternEmails = new Set();
        managerInterns.forEach((intern) => {
          if (
            (intern.learningPaths || []).some(
              (path) =>
                path.assignedBy?.trim().toLowerCase() ===
                managerName.toLowerCase()
            )
          ) {
            learningPathInternEmails.add(intern.email?.trim().toLowerCase());
          }
        });
        const shadowInternIds = new Set(
          shadows
            .filter((shadow) =>
              internIds.has(shadow.employee?._id || shadow.employee)
            )
            .map((shadow) => shadow.employee?._id || shadow.employee)
        );

        if (!cancelled) {
          setInterns(
            [...managerInterns].sort(
              (left, right) =>
                new Date(right.createdAt || 0) - new Date(left.createdAt || 0)
            )
          );
          setAllocationCounts({
            ktMaterials: ktInternEmails.size,
            projects: projectsInternEmails.size,
            learningPaths: learningPathInternEmails.size,
            shadowTasks: shadowInternIds.size,
          });
        }
      } catch (error) {
        console.error("Could not load manager dashboard overview:", error);
        if (!cancelled) {
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Could not load manager dashboard data. Please try again."
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadManagerOverview();
    return () => {
      cancelled = true;
    };
  }, [user?.email, user?.fullName]);

  return (
    <div className="workspace-home">
      <header className="workspace-welcome">
        <div>
         <p className="workspace-eyebrow">
         MANAGER DASHBOARD
       </p>

      <h1>
       Welcome back, {user?.fullName?.split(" ")[0] || "Manager"}
      </h1>

       <p>
        Monitor your interns and their assigned onboarding resources.
        </p>
        </div>
        <button
          className="welcome-profile"
          type="button"
          onClick={() => onNavigate("/manager-dashboard")}
          aria-label="Open your profile"
        >
          {profilePic ? (
            <img src={profilePic} alt="" />
          ) : (
            <span>{selectedAvatar}</span>
          )}
        </button>
      </header>

      <section className="onboarding-summary" aria-label="Onboarding progress">
        <div className="summary-topline">
          <div>
           <span className="summary-kicker">
                MANAGER DASHBOARD
            </span>

           <h2>Manager Operations Overview</h2>
            </div>
             <span className="summary-number">
             {allocationProgress}%
            </span>
          
        </div>
        <div className="summary-track">
           <span
  style={{
    width: `${allocationProgress}%`,
  }}
/>
        </div>
        <div className="summary-bottomline">
            <span>
  {isLoading
    ? "Loading assigned resources..."
    : `${completedAllocations} of ${allocationTotal} resource assignments are in place across your interns.`}
</span>
        </div>
      </section>

      <div className="workspace-stat-grid">
        <div className="workspace-stat">
          <span className="stat-icon stat-blue">
            <Icon name="check" />
          </span>
          <span className="stat-label">
           My Interns
         </span>

         <strong>
  {isLoading || errorMessage ? "—" : totalInterns}
  <small> assigned</small>
</strong>

        </div>

        <div className="workspace-stat">
          <span className="stat-icon stat-green">
            <Icon name="file" />
          </span>

          <span className="stat-label">
           Learning Paths
          </span>

          <strong>
  {isLoading || errorMessage ? "—" : allocationCounts.learningPaths}
  <small> / {totalInterns} interns</small>
</strong>
        </div>

        <div className="workspace-stat">
          <span className="stat-icon stat-amber">
            <Icon name="person" />
          </span>
          <span className="stat-label">
             Project Allocation
        </span>
         <strong className="stat-role">
  {isLoading || errorMessage ? "—" : allocationCounts.projects} / {totalInterns} interns
</strong>
        </div>
      </div>

      <div className="workspace-lower-grid">
        <section className="workspace-panel task-preview">
          <div className="panel-heading">
            <div>
             <p className="panel-eyebrow">
               YOUR TEAM
             </p>

             <h2>My Interns</h2>
            </div>
            <button
              type="button"
              className="text-action"
             onClick={() => onNavigate("/manager-dashboard/interns")}
            >
             View Interns <Icon name="arrow" size={14} />
            </button>
          </div>
    {errorMessage ? (
      <p className="manager-dashboard-error" role="alert">{errorMessage}</p>
    ) : isLoading ? (
      <p className="manager-dashboard-message">Loading your interns...</p>
    ) : interns.length ? (
      <div className="task-preview-list">
{interns.slice(0, 3).map((intern) => (
  <div
    key={intern._id}
    className="task-preview-row"
  >
    <div className="hr-intern-info">
      <strong>{intern.fullName}</strong>

      <small>
        {intern.designation || "Intern"}
      </small>
    </div>

  </div>
))}

 </div>
    ) : (
      <p className="manager-dashboard-message">
        No interns are assigned to your account yet.
      </p>
    )}
</section>

 
        <section className="workspace-panel activity-preview">
          <div className="panel-heading">
            <div>
              <p className="panel-eyebrow">RESOURCE COVERAGE</p>
              <h2>Team Allocation</h2>
            </div>
          </div>
          {errorMessage ? (
            <p className="manager-dashboard-error" role="alert">
              Allocation data is unavailable.
            </p>
          ) : (
          <div className="manager-allocation-list">
            {[
              ["KT Materials", allocationCounts.ktMaterials],
              ["Project Allocation", allocationCounts.projects],
              ["Learning Paths", allocationCounts.learningPaths],
              ["Shadow Tasks", allocationCounts.shadowTasks],
            ].map(([label, count]) => (
              <div className="manager-allocation-row" key={label}>
                <span className="activity-marker marker-blue" />
                <strong>{label}</strong>
                <span>
                  {isLoading ? "—" : `${count} / ${totalInterns} interns`}
                </span>
              </div>
            ))}
          </div>
          )}
        </section>
      </div>
    </div>
  );
}

function InternDirectoryModule() {

  const [interns, setInterns] = useState([]);

  const storedManager = JSON.parse(
  localStorage.getItem("onboardx-user")
);

console.log(storedManager);

  const [searchTerm, setSearchTerm] = useState("");

useEffect(() => {
  fetchInterns();
}, []);

const fetchInterns = async () => {
  try {
    const response = await axios.get(
      "http://localhost:5000/api/auth/interns"
    );

    console.log(response.data);

   const storedManager = JSON.parse(
  localStorage.getItem("onboardx-user")
);

const assignedInterns = response.data.filter(
  (intern) =>
    intern.manager === storedManager.fullName
);

setInterns(assignedInterns);
  } catch (error) {
    console.error(error);
  }
};
const normalizedSearchTerm = searchTerm.trim().toLowerCase();
const filteredInterns = interns.filter((intern) => {
  const searchableFields = [
    intern.fullName,
    intern.email,
    intern.designation,
    intern.accessManagement?.corporateEmail?.value,
    ...(intern.skills || []),
  ];

  return searchableFields.some((value) =>
    value?.toLowerCase().includes(normalizedSearchTerm)
  );
});


  return (
    <section className="module-page">
      <div className="module-heading">
        <div>
          <p className="workspace-eyebrow">
            INTERN DIRECTORY
          </p>

          <h1>Intern Directory</h1>

          <p>
            View and manage all interns.
          </p>
        </div>
      </div>

      <div className="workspace-panel">

      <div
  style={{
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px",
  }}
>
  <h2 style={{ margin: 0 }}>
    Interns
  </h2>
<input
  type="search"
  placeholder="Search intern..."
  className="hr-search"
  value={searchTerm}
  aria-label="Search interns by name, email, designation, or skill"
  onChange={(e) =>
    setSearchTerm(e.target.value)
  }
/>
</div>

<table className="hr-table">
 <thead>
  <tr>
    <th>Name</th>
    <th>Email</th>
    <th>Skills</th>
  </tr>
</thead>

<tbody>
  {filteredInterns.length ? filteredInterns.map((intern) => (
    <tr key={intern._id}>
      <td>{intern.fullName}</td>

      <td>
  {intern.accessManagement?.corporateEmail?.value ||
    "Not Assigned"}
    </td>

      <td>
        {intern.skills?.length
          ? intern.skills.join(", ")
          : "No Skills Added"}
      </td>
    </tr>
  )) : (
    <tr>
      <td colSpan="3">No interns match your search.</td>
    </tr>
  )}
</tbody>
</table>


</div>
    </section>
  );
}

function InternAssetsModule() {
  const [interns, setInterns] = useState([]);

  useEffect(() => {
  fetchInterns();
}, []);

const fetchInterns = async () => {
  try {
    const response = await axios.get(
      "http://localhost:5000/api/auth/interns"
    );

    setInterns(response.data);
  } catch (error) {
    console.error(error);
  }
};
  return(
    <section className="module-page"> 
    <div className="module-heading">
    <div>
      <p className="workspace-eyebrow">
      INTERN ASSETS
      </p>

      <h1>Intern Assets</h1>

      <p>View and manage all intern assets.</p>
      </div>
    </div>

   < div className="workspace-panel">
    <table className="hr-table">
 <thead>
  <tr>
    <th>Name</th>
    <th>Designation</th>
    <th>Corporate Email</th>
    <th>Outlook</th>
    <th>Teams</th>
    <th>VPN</th>
    <th>Shared Drive</th>
  </tr>
</thead>

  <tbody>
 {interns.map((intern) => {
  console.log(
    "Access Management:",
    intern.accessManagement
  );

  return (
    <tr key={intern._id}>
  <td>{intern.fullName}</td>

  <td>{intern.designation}</td>

  <td>
    {intern.accessManagement?.corporateEmail?.value ||
      "Not Assigned"}
  </td>

  <td>
    {intern.accessManagement?.outlook?.value ||
      "Not Assigned"}
  </td>

  <td>
    {intern.accessManagement?.teams?.value ||
      "Not Assigned"}
  </td>

  <td>
    {intern.accessManagement?.vpn?.value ||
      "Not Assigned"}
  </td>

  <td>
    {intern.accessManagement?.sharedDrive?.value ||
      "Not Assigned"}
  </td>
</tr>
  );
})}
  </tbody>
</table>

      </div>
      </section>
  )
}

function LearningPathsModule() {
  const [interns, setInterns] = useState([]);
  const [selectedInternId, setSelectedInternId] = useState("");
  const [learningPathName, setLearningPathName] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedPathIndex, setSelectedPathIndex] = useState(null);
  const [editedPathName, setEditedPathName] = useState("");
  const [isRenamingPath, setIsRenamingPath] = useState(false);
  const [newPathSuggestion, setNewPathSuggestion] = useState("");
  const [selectedPathSuggestion, setSelectedPathSuggestion] = useState("");
  const [isSavingSuggestion, setIsSavingSuggestion] = useState(false);

  const getPathTitle = (path) =>
    typeof path === "string" ? path : path?.title || "";

  useEffect(() => {
    let isCurrent = true;

    const fetchAssignedInterns = async () => {
      try {
        const storedManager = JSON.parse(
          localStorage.getItem("onboardx-user") || "null"
        );

        if (!storedManager?.fullName) {
          throw new Error("Unable to identify the logged-in manager.");
        }

        const response = await axios.get(
          "http://localhost:5000/api/auth/interns"
        );

        if (!Array.isArray(response.data)) {
          throw new Error("The interns response was not a list.");
        }

        if (isCurrent) {
          setInterns(
            response.data.filter(
              (intern) => intern.manager === storedManager.fullName
            )
          );
        }
      } catch (error) {
        console.error(error);
        if (isCurrent) {
          setErrorMessage("Unable to load your assigned interns. Please try again.");
        }
      } finally {
        if (isCurrent) setLoading(false);
      }
    };

    fetchAssignedInterns();
    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedInternId) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setSelectedInternId("");
        setLearningPathName("");
        setSelectedPathIndex(null);
        setEditedPathName("");
        setIsRenamingPath(false);
      }
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selectedInternId]);

  const selectedIntern = interns.find(
    (intern) => intern._id === selectedInternId
  );
  const selectedPathAlreadyAssigned = selectedIntern?.learningPaths?.some(
    (path) =>
      getPathTitle(path).trim().toLocaleLowerCase() ===
      learningPathName.trim().toLocaleLowerCase()
  );
  const selectedPath = selectedIntern?.learningPaths?.[selectedPathIndex];
  const editedPathAlreadyExists = selectedIntern?.learningPaths?.some(
    (path, index) =>
      index !== selectedPathIndex &&
      getPathTitle(path).trim().toLocaleLowerCase() ===
        editedPathName.trim().toLocaleLowerCase()
  );

  const handleAssignLearningPath = async(event) => {
    event.preventDefault();
    const title = learningPathName.trim();
    if (!selectedIntern || !title || selectedPathAlreadyAssigned) return;

   const storedManager = JSON.parse(
  localStorage.getItem("onboardx-user")
);

await axios.post(
  "http://localhost:5000/api/auth/assign-learning-path",
  {
    email: selectedIntern.email,
    title,
    assignedBy: storedManager.fullName,
    suggestion: newPathSuggestion.trim(),
  }
);

console.log("LEARNING PATH SAVED");

setInterns((currentInterns) =>
  currentInterns.map((intern) =>
    intern._id === selectedInternId
      ? {
          ...intern,
          learningPaths: [
            ...(intern.learningPaths || []),
            {
              title,
              status: "Pending",
              assignedBy: storedManager.fullName,
              suggestion: newPathSuggestion.trim(),
            },
          ],
        }
      : intern
  )
);

setLearningPathName("");
setNewPathSuggestion("");
setSelectedPathIndex(null);
setIsRenamingPath(false);
  };

  const handleSavePathSuggestion = async () => {
    if (!selectedIntern || selectedPathIndex === null || isSavingSuggestion) return;

    setIsSavingSuggestion(true);
    try {
      const suggestion = selectedPathSuggestion.trim();
      await axios.put(
        "http://localhost:5000/api/auth/learning-path-suggestion",
        {
          email: selectedIntern.email,
          pathIndex: selectedPathIndex,
          suggestion,
        }
      );

      setInterns((currentInterns) =>
        currentInterns.map((intern) => {
          if (intern._id !== selectedInternId) return intern;
          const learningPaths = [...(intern.learningPaths || [])];
          const path = learningPaths[selectedPathIndex];
          learningPaths[selectedPathIndex] =
            typeof path === "string"
              ? { title: path, suggestion }
              : { ...path, suggestion };
          return { ...intern, learningPaths };
        })
      );
      setErrorMessage("");
    } catch (error) {
      console.error("Could not save learning path suggestion:", error);
      setErrorMessage("Could not save the suggestion. Please try again.");
    } finally {
      setIsSavingSuggestion(false);
    }
  };

  const handleRenameLearningPath = async() => {
     console.log("Rename function called");

    if (!isRenamingPath) {
      if (selectedPathIndex === null || !selectedPath) return;
      setEditedPathName(getPathTitle(selectedPath));
      setIsRenamingPath(true);
      return;
    }

    const title = editedPathName.trim();
    if (
      !selectedIntern ||
      selectedPathIndex === null ||
      !title ||
      editedPathAlreadyExists
    ) {
      return;
    }

    await axios.put(
  "http://localhost:5000/api/auth/rename-learning-path",
  {
    email: selectedIntern.email,
    pathIndex: selectedPathIndex,
    title,
  }
);

    setInterns((currentInterns) =>
      currentInterns.map((intern) => {
        if (intern._id !== selectedInternId) return intern;

        const learningPaths = [...(intern.learningPaths || [])];
        const path = learningPaths[selectedPathIndex];
        learningPaths[selectedPathIndex] =
          typeof path === "string" ? title : { ...path, title };
        return { ...intern, learningPaths };
      })
    );
    setIsRenamingPath(false);
  };

  const handleDeleteLearningPath = async () => {
      console.log("Delete function called");

    if (!selectedIntern || selectedPathIndex === null) return;

    await axios.delete(
  "http://localhost:5000/api/auth/delete-learning-path",
  {
    data: {
      email: selectedIntern.email,
      pathIndex: selectedPathIndex,
    },
  }
);

console.log("DELETE API CALLED");
    

    setInterns((currentInterns) =>
      currentInterns.map((intern) =>
        intern._id === selectedInternId
          ? {
              ...intern,
              learningPaths: (intern.learningPaths || []).filter(
                (_, index) => index !== selectedPathIndex
              ),
            }
          : intern
      )
    );
    setSelectedPathIndex(null);
    setEditedPathName("");
    setIsRenamingPath(false);
  };

  const closeLearningPathsModal = () => {
    setSelectedInternId("");
    setLearningPathName("");
    setSelectedPathIndex(null);
    setEditedPathName("");
    setIsRenamingPath(false);
  };

  return (
    <section className="module-page learning-paths-page">
      <header className="learning-paths-header">
        <h1>Learning Paths</h1>
      </header>

      <div className="learning-paths-content">
        <div className="workspace-panel learning-paths-panel">
          <div className="learning-paths-list-heading">
            <h2>Assigned Interns</h2>
            {!loading && !errorMessage && (
              <span className="learning-paths-count">
                {interns.length} {interns.length === 1 ? "intern" : "interns"}
              </span>
            )}
          </div>

          {loading ? (
            <p className="learning-paths-list-message">
              Loading assigned interns...
            </p>
          ) : errorMessage ? (
            <p className="learning-paths-list-message learning-paths-error">
              {errorMessage}
            </p>
          ) : interns.length ? (
            <div className="learning-paths-table-scroll">
              <table className="learning-paths-table">
                <thead>
                  <tr>
                    <th scope="col">Intern Name</th>
                    <th scope="col">Designation</th>
                    <th scope="col">Current Learning Path</th>
                    <th scope="col">Learning Status</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {interns.map((intern) => {
                    const paths = Array.isArray(intern.learningPaths)
                      ? intern.learningPaths.filter((path) =>
                          getPathTitle(path).trim()
                        )
                      : [];

                    return (
                      <tr key={intern._id}>
                        <td className="learning-paths-intern-name">
                          {intern.fullName || intern.name || "Unnamed intern"}
                        </td>
                        <td>{intern.designation || "Intern"}</td>
                        <td>
                          {paths.length ? (
                            <div className="learning-paths-cell-list">
                              {paths.map((path, index) => (
                                <span key={`${intern._id}-path-${index}`}>
                                  {getPathTitle(path)}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="learning-paths-not-assigned">
                              Not Assigned
                            </span>
                          )}
                        </td>
                        <td>
                          {paths.length ? (
                            <div className="learning-paths-cell-list">
                              {paths.map((path, index) => {
                                const status =
                                  typeof path === "string"
                                    ? "Pending"
                                    : path.status || "Pending";

                                return (
                                  <span
                                    className={`learning-path-status learning-path-status-${status
                                      .toLowerCase()
                                      .replace(/[^a-z]+/g, "-")}`}
                                    key={`${intern._id}-status-${index}`}
                                  >
                                    {status}
                                  </span>
                                );
                              })}
                            </div>
                          ) : (
                            <span className="learning-paths-not-assigned">
                              Not Assigned
                            </span>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="learning-path-assign-button"
                            onClick={() => {
                              setLearningPathName("");
                              setSelectedPathIndex(null);
                              setIsRenamingPath(false);
                              setSelectedInternId(intern._id);
                            }}
                          >
                            Manage Learning Paths
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="learning-paths-list-message">
              No interns are assigned to your account yet.
            </p>
          )}
        </div>
      </div>

      {selectedIntern && (
        <div
          className="learning-path-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeLearningPathsModal();
          }}
        >
          <section
            className="learning-path-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="learning-path-modal-title"
          >
            <div className="learning-path-modal-header">
              <div>
                <h2 id="learning-path-modal-title">Manage Learning Paths</h2>
                <p>
                  Manage paths for{" "}
                  {selectedIntern.fullName || selectedIntern.name || "this intern"}.
                </p>
              </div>
              <button
                type="button"
                className="learning-path-modal-close"
                onClick={closeLearningPathsModal}
              >
                Done
              </button>
            </div>

            <div className="learning-path-modal-section">
              <h3>Current learning paths</h3>
              {selectedIntern.learningPaths?.length ? (
                <div className="learning-path-modal-chips">
                  {selectedIntern.learningPaths.map((path, index) => (
                    <button
                      type="button"
                      className={`learning-path-modal-chip${
                        selectedPathIndex === index
                          ? " learning-path-modal-chip-selected"
                          : ""
                      }`}
                      aria-pressed={selectedPathIndex === index}
                      key={`${selectedIntern._id}-manage-path-${index}`}
                      onClick={() => {
                        setSelectedPathIndex(index);
                        setEditedPathName("");
                        setIsRenamingPath(false);
                        setSelectedPathSuggestion(
                          typeof path === "string" ? "" : path.suggestion || ""
                        );
                      }}
                    >
                      {getPathTitle(path)}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="learning-path-modal-empty">
                  No learning paths assigned.
                </p>
              )}
              <div className="learning-path-modal-actions learning-path-manage-actions">
              <button
             type="button"
           className="learning-path-modal-cancel"
            disabled={selectedPathIndex === null}
             onClick={handleRenameLearningPath}
            >
  {isRenamingPath ? "Save Rename" : "Edit"}
</button>
              <button
  type="button"
  className="learning-path-modal-delete"
  disabled={selectedPathIndex === null}
  onClick={handleDeleteLearningPath}
>
  Delete
</button>
              </div>
            </div>

            {selectedPathIndex !== null && selectedPath && (
              <section className="learning-path-modal-section">
                <h3>Suggestion for intern</h3>
                <label htmlFor="learning-path-suggestion">
                  Add a short suggestion that will appear in the intern&apos;s Learning Path.
                </label>
                <textarea
                  id="learning-path-suggestion"
                  className="learning-path-suggestion-input"
                  value={selectedPathSuggestion}
                  onChange={(event) =>
                    setSelectedPathSuggestion(event.target.value)
                  }
                  placeholder="For example: Read about React components, props, and state."
                  rows={3}
                />
                <div className="learning-path-modal-actions">
                  <button
                    type="button"
                    className="learning-path-modal-submit"
                    onClick={handleSavePathSuggestion}
                    disabled={isSavingSuggestion}
                  >
                    {isSavingSuggestion ? "Saving..." : "Save Suggestion"}
                  </button>
                </div>
                {isRenamingPath && (
                  <>
                    <label htmlFor="learning-path-rename">Path Name</label>
                    <input
                      id="learning-path-rename"
                      type="text"
                      autoFocus
                      value={editedPathName}
                      onChange={(event) => setEditedPathName(event.target.value)}
                    />
                    {editedPathAlreadyExists && (
                      <p className="learning-path-assignment-note">
                        A learning path with this name is already assigned.
                      </p>
                    )}
                  </>
                )}
                
              </section>
            )}

            <form
              className="learning-path-modal-section"
              onSubmit={handleAssignLearningPath}
            >
              <h3>Add New Learning Path</h3>
              <label htmlFor="learning-path-assignment-name">Path Name</label>
              <input
                id="learning-path-assignment-name"
                type="text"
                required
                value={learningPathName}
                onChange={(event) => setLearningPathName(event.target.value)}
                placeholder="Enter a learning path"
              />
              <label htmlFor="learning-path-new-suggestion">
                Suggestion for intern
              </label>
              <textarea
                id="learning-path-new-suggestion"
                className="learning-path-suggestion-input"
                value={newPathSuggestion}
                onChange={(event) => setNewPathSuggestion(event.target.value)}
                placeholder="Add a short, practical recommendation"
                rows={3}
              />
              {selectedPathAlreadyAssigned && (
                <p className="learning-path-assignment-note">
                  This learning path is already assigned to this intern.
                </p>
              )}
              <div className="learning-path-modal-actions">
                <button
                  type="submit"
                  className="learning-path-modal-submit"
                  disabled={!learningPathName.trim() || selectedPathAlreadyAssigned}
                >
                  Add Path
                </button>
              </div>
            </form>

          </section>
        </div>
      )}
    </section>
  );
}

function KTMaterialsModule() {
  const [interns, setInterns] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [viewingMaterial, setViewingMaterial] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [topic, setTopic] = useState("");
  const [assignedInternEmails, setAssignedInternEmails] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [keptFiles, setKeptFiles] = useState([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [managerEmail, setManagerEmail] = useState("");
  const [materialToDelete, setMaterialToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  

  const loadData = async () => {
    const storedManager = JSON.parse(
      localStorage.getItem("onboardx-user") || "null"
    );
    if (!storedManager?.email) {
      setErrorMessage("Unable to identify the logged-in manager.");
      setLoading(false);
      return;
    }

    setManagerEmail(storedManager.email);
    try {
      const [internResponse, materialsResponse] = await Promise.all([
        axios.get("http://localhost:5000/api/auth/interns"),
        axios.get("http://localhost:5000/api/auth/kt-materials", {
          params: { managerEmail: storedManager.email },
        }),
      ]);

      if (!Array.isArray(internResponse.data) || !Array.isArray(materialsResponse.data)) {
        throw new Error("The server returned an invalid KT materials response.");
      }

      setInterns(
        internResponse.data.filter(
          (intern) => intern.manager === storedManager.fullName
        )
      );
      setMaterials(materialsResponse.data);
      setErrorMessage("");
    } catch (error) {
      console.error("Could not load KT materials:", error);
      setErrorMessage(
        error.response?.data?.message ||
          "Could not load KT materials. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setTopic("");
    setAssignedInternEmails([]);
    setNewFiles([]);
    setKeptFiles([]);
    setEditingMaterial(null);
    setShowForm(false);
    setErrorMessage("");
  };

  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (material) => {
    setEditingMaterial(material);
    setTitle(material.title);
    setDescription(material.description || "");
    setTopic(material.topic);
    setAssignedInternEmails(
      (material.assignedInterns || []).map((intern) => intern.email)
    );
    setKeptFiles(material.files || []);
    setNewFiles([]);
    setErrorMessage("");
    setShowForm(true);
  };

  const toggleAssignedIntern = (email) => {
    setAssignedInternEmails((current) =>
      current.includes(email)
        ? current.filter((value) => value !== email)
        : [...current, email]
    );
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!assignedInternEmails.length) {
      setErrorMessage("Select at least one assigned intern.");
      return;
    }

    setIsSaving(true);
    setErrorMessage("");
    try {
      const formData = new FormData();
      formData.append("managerEmail", managerEmail);
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("topic", topic.trim());
      formData.append(
        "assignedInternEmails",
        JSON.stringify(assignedInternEmails)
      );
      formData.append(
        "keptStoredNames",
        JSON.stringify(keptFiles.map((file) => file.storedName))
      );
      newFiles.forEach((file) => formData.append("files", file));

      const response = editingMaterial
        ? await axios.put(
            `http://localhost:5000/api/auth/kt-materials/${editingMaterial._id}`,
            formData
          )
        : await axios.post(
            "http://localhost:5000/api/auth/kt-materials",
            formData
          );

          await fetchShadowTasks();
          
      const savedMaterial = response.data;
      setMaterials((current) =>
        editingMaterial
          ? current.map((item) =>
              item._id === savedMaterial._id ? savedMaterial : item
            )
          : [savedMaterial, ...current]
      );
      resetForm();
    } catch (error) {
      console.error("Could not save KT material:", error);
      setErrorMessage(
        error.response?.data?.message ||
          "Could not save KT material. Please check the files and try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (material) => {
    setIsDeleting(true);
    setErrorMessage("");
    try {
      await axios.delete(
        `http://localhost:5000/api/auth/kt-materials/${material._id}`,
        { data: { managerEmail } }
      );
      setMaterials((current) =>
        current.filter((item) => item._id !== material._id)
      );
      if (viewingMaterial?._id === material._id) setViewingMaterial(null);
      setMaterialToDelete(null);
      return true;
    } catch (error) {
      console.error("Could not delete KT material:", error);
      setErrorMessage(
        error.response?.data?.message ||
          "Could not delete KT material. Please try again."
      );
      return false;
    } finally {
      setIsDeleting(false);
    }
  };

  const getFileUrl = (materialId, storedName) =>
    `http://localhost:5000/api/auth/kt-materials/${encodeURIComponent(materialId)}/files/${encodeURIComponent(storedName)}`;

  return (
    <section className="module-page kt-materials-page">
      <div className="module-heading">
        <div>
          <p className="workspace-eyebrow">KNOWLEDGE SHARING</p>
          <h1>KT Materials</h1>
          <p>Share reference materials from knowledge transfer discussions.</p>
        </div>
        <button
          type="button"
          className="kt-material-primary-button"
          onClick={openCreateForm}
        >
          Upload KT Material
        </button>
      </div>

      {errorMessage && !showForm && (
        <p className="kt-material-page-error" role="alert">{errorMessage}</p>
      )}

      {loading ? (
        <div className="workspace-panel kt-materials-message">Loading KT materials...</div>
      ) : materials.length ? (
        <div className="kt-material-grid">
          {materials.map((material) => (
            <article className="workspace-panel kt-material-card" key={material._id}>
              <div className="kt-material-card-heading">
                <span className="kt-material-topic">{material.topic}</span>
                <time dateTime={material.createdAt}>
                  {new Date(material.createdAt).toLocaleDateString()}
                </time>
              </div>
              <h2>{material.title}</h2>
              <p>{material.description || "No description provided."}</p>
              <div className="kt-material-card-meta">
                <span>{material.files?.length || 0} files</span>
                <span>{material.assignedInterns?.length || 0} interns</span>
              </div>
              <div className="kt-material-card-actions">
                <button type="button" onClick={() => setViewingMaterial(material)}>
                  View
                </button>
                <button type="button" onClick={() => openEditForm(material)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="kt-material-delete-action"
                  onClick={() => setMaterialToDelete(material)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="workspace-panel kt-materials-message">
          <h2>No KT materials yet</h2>
          <p>Upload reference files and share them with your assigned interns.</p>
        </div>
      )}

      {showForm && (
        <div className="assign-asset-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !isSaving) resetForm();
        }}>
          <section className="assign-asset-modal kt-material-form-modal" role="dialog" aria-modal="true" aria-labelledby="kt-material-form-title">
            <header className="assign-asset-header">
              <h2 id="kt-material-form-title">
                {editingMaterial ? "Edit KT Material" : "Upload KT Material"}
              </h2>
              <p>Share documents and reference files with your assigned interns.</p>
            </header>
            {errorMessage && <p className="kt-material-form-error" role="alert">{errorMessage}</p>}
            <form onSubmit={handleSave}>
              <div className="assign-asset-fields">
                <label className="assign-asset-field">
                  <span>Title</span>
                  <input className="assign-asset-control" required value={title} onChange={(event) => setTitle(event.target.value)} />
                </label>
                <label className="assign-asset-field">
                  <span>Description</span>
                  <textarea className="assign-asset-control kt-material-description" value={description} onChange={(event) => setDescription(event.target.value)} />
                </label>
                <label className="assign-asset-field">
                  <span>Technology / Topic</span>
                  <input className="assign-asset-control" required value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="e.g. React" />
                </label>
                <fieldset className="kt-material-intern-picker">
                  <legend>Assign to interns</legend>
                  {interns.length ? interns.map((intern) => (
                    <label key={intern._id}>
                      <input
                        type="checkbox"
                        checked={assignedInternEmails.includes(intern.email)}
                        onChange={() => toggleAssignedIntern(intern.email)}
                      />
                      <span>{intern.fullName} <small>{intern.designation || "Intern"}</small></span>
                    </label>
                  )) : <p>No interns are assigned to your account.</p>}
                </fieldset>
                {editingMaterial && keptFiles.length > 0 && (
                  <fieldset className="kt-material-intern-picker">
                    <legend>Uploaded files</legend>
                    {keptFiles.map((file) => (
                      <label key={file.storedName}>
                        <input
                          type="checkbox"
                          checked
                          onChange={() => setKeptFiles((current) => current.filter((item) => item.storedName !== file.storedName))}
                        />
                        <span>{file.originalName}</span>
                      </label>
                    ))}
                  </fieldset>
                )}
                <label className="assign-asset-field">
                  <span>{editingMaterial ? "Add more files" : "Files"}</span>
                  <input
                    className="assign-asset-control kt-material-file-input"
                    type="file"
                    multiple
                    accept=".pdf,.ppt,.pptx,.doc,.docx"
                    onChange={(event) => setNewFiles(Array.from(event.target.files || []))}
                  />
                  <small>PDF, PPT, PPTX, DOC, DOCX</small>
                </label>
              </div>
              <div className="assign-asset-actions">
                <button type="button" className="assign-asset-button assign-asset-button-secondary" onClick={resetForm} disabled={isSaving}>Cancel</button>
                <button type="submit" className="assign-asset-button assign-asset-button-primary" disabled={isSaving || !interns.length}>
                  {isSaving ? "Saving..." : "Save KT Material"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {viewingMaterial && (
        <div className="assign-asset-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setViewingMaterial(null);
        }}>
          <section className="assign-asset-modal kt-material-view-modal" role="dialog" aria-modal="true" aria-labelledby="kt-material-view-title">
            <header className="assign-asset-header">
              <h2 id="kt-material-view-title">{viewingMaterial.title}</h2>
              <p>{viewingMaterial.topic} · Created {new Date(viewingMaterial.createdAt).toLocaleDateString()}</p>
            </header>
            <p className="kt-material-view-description">{viewingMaterial.description || "No description provided."}</p>
            <h3>Files</h3>
            {viewingMaterial.files?.length ? (
              <ul className="kt-material-file-list">
                {viewingMaterial.files.map((file) => (
                  <li key={file.storedName}>
                    <a
                      href={getFileUrl(viewingMaterial._id, file.storedName)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {file.originalName}
                    </a>
                  </li>
                ))}
              </ul>
            ) : <p>No files uploaded.</p>}
            <h3>Assigned interns ({viewingMaterial.assignedInterns?.length || 0})</h3>
            <ul className="kt-material-file-list">
              {(viewingMaterial.assignedInterns || []).map((intern) => (
                <li key={intern.email}>{intern.fullName} <span>{intern.email}</span></li>
              ))}
            </ul>
            <div className="assign-asset-actions">
              <button type="button" className="assign-asset-button assign-asset-button-secondary" onClick={() => setViewingMaterial(null)}>Close</button>
              <button type="button" className="assign-asset-button assign-asset-button-primary" onClick={() => {
                const material = viewingMaterial;
                setViewingMaterial(null);
                openEditForm(material);
              }}>Edit</button>
            </div>
          </section>
        </div>
      )}

      {materialToDelete && (
        <div
          className="assign-asset-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isDeleting) {
              setMaterialToDelete(null);
            }
          }}
        >
          <section
            className="assign-asset-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="kt-material-delete-title"
          >
            <header className="assign-asset-header">
              <h2 id="kt-material-delete-title">Delete KT Material</h2>
              <p>
                Are you sure you want to delete
                <strong> "{materialToDelete.title}"</strong>?
              </p>
            </header>
            <p>This will permanently delete the KT Material and all uploaded files.</p>
            <div className="assign-asset-actions">
              <button
                type="button"
                className="assign-asset-button assign-asset-button-secondary"
                onClick={() => setMaterialToDelete(null)}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="assign-asset-button kt-material-delete-action"
                onClick={() => handleDelete(materialToDelete)}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Delete Material"}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

function ShadowTasksModule() {
  const [showForm, setShowForm] = useState(false);
  const [sessionName, setSessionName] = useState("");
  const [employee, setEmployee] = useState("");
  const [description, setDescription] = useState("");
  const [totalHours, setTotalHours] = useState("");
  const [users, setUsers] = useState([]);
  const [shadowTasks, setShadowTasks] = useState([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isLoadingShadowTasks, setIsLoadingShadowTasks] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const fetchShadowTasks = async () => {
    if (!shadowTasks.length) setIsLoadingShadowTasks(true);
    try {
      const response = await axios.get(
        "http://localhost:5000/api/auth/shadow"
      );
      const tasks = response.data?.data;
      if (!Array.isArray(tasks)) {
        throw new Error("The server returned an invalid Shadow Tasks response.");
      }
      setShadowTasks(tasks);
      return true;
    } catch (error) {
      console.error("Could not load Shadow Tasks:", error);
      setErrorMessage(
        error.response?.data?.message ||
          "Could not load Shadow Tasks. Please try again."
      );
      return false;
    } finally {
      setIsLoadingShadowTasks(false);
    }
  };

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await axios.get(
          "http://localhost:5000/api/auth/all-users"
        );
        const storedManager = JSON.parse(
          localStorage.getItem("onboardx-user") || "null"
        );
        const allUsers = Array.isArray(response.data?.users)
          ? response.data.users
          : [];

        setUsers(
          allUsers.filter(
            (user) =>
              user.role === "intern" &&
              user.manager === storedManager?.fullName
          )
        );
      } catch (error) {
        console.error("Could not load interns for Shadow Tasks:", error);
        setErrorMessage("Could not load interns. Please try again.");
      } finally {
        setIsLoadingUsers(false);
      }
    };

    fetchUsers();
    fetchShadowTasks();
  }, []);

  const handleCreateShadowTask = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      await axios.post("http://localhost:5000/api/auth/shadow", {
        sessionName: sessionName.trim(),
        employee,
        description: description.trim(),
        totalHours,
      });

      setSessionName("");
      setEmployee("");
      setDescription("");
      setTotalHours("");
      setShowForm(false);
      await fetchShadowTasks();
      setSuccessMessage("Shadow task created successfully.");
    } catch (error) {
      console.error("Could not create Shadow Task:", error);
      setErrorMessage(
        error.response?.data?.message ||
          "Could not create Shadow Task. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="module-page shadow-tasks-page">
      <div className="module-heading">
        <div>
          <h1>Shadow Tasks</h1>
          <p>Assign shadowing sessions to your interns.</p>
        </div>
        {!showForm && (
          <button
            type="button"
            className="kt-material-primary-button"
            onClick={() => {
              setErrorMessage("");
              setSuccessMessage("");
              setShowForm(true);
            }}
          >
            Create Shadow Task
          </button>
        )}
      </div>

      {errorMessage && (
        <p className="kt-material-page-error" role="alert">
          {errorMessage}
        </p>
      )}
      {successMessage && (
        <p className="shadow-task-success" role="status">
          {successMessage}
        </p>
      )}

      {showForm && (
        <form
          className="workspace-panel shadow-task-form"
          onSubmit={handleCreateShadowTask}
        >
          <div className="shadow-task-form-fields">
            <label className="assign-asset-field">
              <span>Session Name</span>
              <input
                className="assign-asset-control"
                type="text"
                value={sessionName}
                onChange={(event) => setSessionName(event.target.value)}
                placeholder="Enter session name"
                required
              />
            </label>

            <label className="assign-asset-field">
              <span>Select Intern</span>
              <select
                className="assign-asset-control"
                value={employee}
                onChange={(event) => setEmployee(event.target.value)}
                required
                disabled={isLoadingUsers || !users.length}
              >
                <option value="">
                  {isLoadingUsers ? "Loading interns..." : "Select an intern"}
                </option>
                {users.map((user) => (
                  <option key={user._id} value={user._id}>
                    {user.fullName}
                  </option>
                ))}
              </select>
            </label>

            <label className="assign-asset-field">
              <span>Description</span>
              <textarea
                className="assign-asset-control shadow-task-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe the shadowing task"
                required
              />
            </label>

            <label className="assign-asset-field">
              <span>Total Hours</span>
              <input
                className="assign-asset-control"
                type="number"
                min="1"
                step="0.5"
                value={totalHours}
                onChange={(event) => setTotalHours(event.target.value)}
                placeholder="Enter total hours"
                required
              />
            </label>
          </div>

          <div className="assign-asset-actions shadow-task-actions">
            <button
              type="button"
              className="assign-asset-button assign-asset-button-secondary"
              onClick={() => setShowForm(false)}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="assign-asset-button assign-asset-button-primary"
              disabled={isSaving || isLoadingUsers || !users.length}
            >
              {isSaving ? "Creating..." : "Create Shadow Task"}
            </button>
          </div>
        </form>
      )}

      <section className="shadow-task-list-section" aria-labelledby="created-shadow-tasks-title">
        <h2 id="created-shadow-tasks-title">Created Shadow Tasks</h2>
        {isLoadingShadowTasks ? (
          <div className="workspace-panel shadow-task-message">
            Loading shadow tasks...
          </div>
        ) : shadowTasks.length ? (
          <div className="shadow-task-list">
            {shadowTasks.map((task) => (
              <article className="workspace-panel shadow-task-card" key={task._id}>
                <div className="shadow-task-card-heading">
                  <h3>{task.sessionName}</h3>
                  <span>{task.totalHours} hours</span>
                </div>
                <p className="shadow-task-assignee">
                  Assigned to:{" "}
                  {task.employee?.fullName || "Intern name unavailable"}
                </p>
                <p className="shadow-task-card-description">{task.description}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="workspace-panel shadow-task-message">
            <p>No shadow tasks created yet.</p>
          </div>
        )}
      </section>
    </section>
  );
}

function ProjectAllocationModule({ user }) {
  const [projectName, setProjectName] = useState("");
  const [technology, setTechnology] = useState("");
  const [selectedIntern, setSelectedIntern] = useState("");
  const [interns, setInterns] = useState([]);
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingProjectId, setDeletingProjectId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const managerEmail = user?.email?.trim().toLowerCase();
  const managerName = user?.fullName;

  useEffect(() => {
    let isCurrent = true;

    const fetchProjectData = async () => {
      if (!managerEmail || !managerName) {
        setErrorMessage("Manager account information is unavailable.");
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setErrorMessage("");

      try {
        const [internsResponse, projectsResponse] = await Promise.all([
          axios.get("http://localhost:5000/api/auth/interns"),
          axios.get("http://localhost:5000/api/auth/projects"),
        ]);
        if (!Array.isArray(internsResponse.data) || !Array.isArray(projectsResponse.data)) {
          throw new Error("The server returned invalid project allocation data.");
        }

        if (isCurrent) {
          const managerInterns = internsResponse.data.filter(
            (intern) => intern.manager === managerName
          );
          const managerInternEmails = new Set(
            managerInterns.map((intern) => intern.email?.toLowerCase())
          );

          setInterns(managerInterns);
          setProjects(
            projectsResponse.data.filter(
              (project) => {
                const projectManagerEmail =
                  project.managerEmail?.trim().toLowerCase();
                return projectManagerEmail
                  ? projectManagerEmail === managerEmail
                  : managerInternEmails.has(
                      project.assignedIntern?.toLowerCase()
                    );
              }
            )
          );
        }
      } catch (error) {
        console.error("Could not load project allocation data:", error);
        if (isCurrent) {
          setErrorMessage(
            error.response?.data?.message ||
              error.message ||
              "Could not load project allocation data. Please try again."
          );
        }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };

    fetchProjectData();
    return () => {
      isCurrent = false;
    };
  }, [managerEmail, managerName]);

  const handleCreateProject = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    if (!selectedIntern || !managerEmail) {
      setErrorMessage("Select an assigned intern before creating a project.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await axios.post(
        "http://localhost:5000/api/auth/projects",
        {
          projectName: projectName.trim(),
          technology: technology.trim(),
          assignedIntern: selectedIntern,
          managerEmail,
          status: "Assigned",
        }
      );

      if (!response.data?._id) {
        throw new Error("The server did not return the created project.");
      }

      setProjects((currentProjects) => [response.data, ...currentProjects]);
      setProjectName("");
      setTechnology("");
      setSelectedIntern("");
    } catch (error) {
      console.error("Could not create project:", error);
      setErrorMessage(
        error.response?.data?.message ||
          error.message ||
          "Could not create project. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProject = async (projectId) => {
    setErrorMessage("");
    setDeletingProjectId(projectId);
    try {
      await axios.delete(
        `http://localhost:5000/api/auth/projects/${projectId}`
      );
      setProjects((currentProjects) =>
        currentProjects.filter((project) => project._id !== projectId)
      );
    } catch (error) {
      console.error("Could not delete project:", error);
      setErrorMessage(
        error.response?.data?.message ||
          "Could not delete project. Please try again."
      );
    } finally {
      setDeletingProjectId("");
    }
  };

  const internByEmail = new Map(
    interns.map((intern) => [intern.email?.toLowerCase(), intern])
  );

  return (
    <section className="module-page project-allocation-page">
      <div className="module-heading">
        <div>
          <p className="workspace-eyebrow">PROJECT MANAGEMENT</p>
          <h1>Project Allocation</h1>
          <p>Create projects and assign them to your interns.</p>
        </div>
      </div>

      <form
        className="workspace-panel project-allocation-form"
        onSubmit={handleCreateProject}
      >
        <h2>Create Project</h2>
        <div className="project-allocation-fields">
          <label>
            <span>Project Name</span>
            <input
              type="text"
              className="hr-search"
              value={projectName}
              onChange={(event) => setProjectName(event.target.value)}
              required
            />
          </label>
          <label>
            <span>Technology</span>
            <input
              type="text"
              className="hr-search"
              value={technology}
              onChange={(event) => setTechnology(event.target.value)}
              required
            />
          </label>
          <label>
            <span>Assigned Intern</span>
            <select
              className="hr-search"
              value={selectedIntern}
              onChange={(event) => setSelectedIntern(event.target.value)}
              required
              disabled={isLoading || !interns.length}
            >
              <option value="">
                {isLoading ? "Loading interns..." : "Select intern"}
              </option>
              {interns.map((intern) => (
                <option key={intern._id} value={intern.email}>
                  {intern.fullName || "Intern name unavailable"}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button
          type="submit"
          className="text-action"
          disabled={isSaving || isLoading || !interns.length}
        >
          {isSaving ? "Creating..." : "Create Project"}
        </button>
        {errorMessage && (
          <p className="project-allocation-error" role="alert">
            {errorMessage}
          </p>
        )}
      </form>

      <section
        className="workspace-panel project-allocation-list"
        aria-labelledby="assigned-projects-heading"
      >
        <h2 id="assigned-projects-heading">Assigned Projects</h2>
        <div className="project-allocation-table-wrapper">
          <table className="hr-table project-allocation-table">
            <thead>
              <tr>
                <th scope="col">Project Name</th>
                <th scope="col">Technology</th>
                <th scope="col">Assigned Intern</th>
                <th scope="col">Corporate Email</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="6">Loading assigned projects...</td>
                </tr>
              ) : projects.length ? (
                projects.map((project) => {
                  const intern = internByEmail.get(
                    project.assignedIntern?.toLowerCase()
                  );
                  return (
                    <tr key={project._id}>
                      <td>{project.projectName}</td>
                      <td>{project.technology}</td>
                      <td>{intern?.fullName || "Intern unavailable"}</td>
                      <td>
                        {intern?.accessManagement?.corporateEmail?.value ||
                          "Not assigned"}
                      </td>
                      <td>{project.status || "Assigned"}</td>
                      <td>
                        <button
                          type="button"
                          className="text-action project-delete-action"
                          onClick={() => handleDeleteProject(project._id)}
                          disabled={deletingProjectId === project._id}
                        >
                          {deletingProjectId === project._id
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6">No projects assigned yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}




function ModulePage({
  section,
  role,
  user,
  setUser,
  profilePic,
  selectedAvatar,
  onNavigate,
  setTheme,
  theme,
}) {

    if (section === "dashboard")
  return (
    <DashboardHome
      role={role}
      user={user}
      profilePic={profilePic}
      selectedAvatar={selectedAvatar}
      onNavigate={onNavigate}
    />
  );

  if (section === "interns")
  return <InternDirectoryModule />;

if (section === "learning")
  return <LearningPathsModule />;

if (section === "ktmaterials")
  return <KTMaterialsModule />;

if (section === "shadowtasks")
  return <ShadowTasksModule />;

if (section === "projects")
  return <ProjectAllocationModule user={user} />;

  if (section === "settings")
    return <SettingsModule theme={theme} setTheme={setTheme} />;
  return <ActivityModule user={user} />;

}

function TasksModule({user , setUser}) {
 const [done, setDone] = useState([]);

const profileCompleted =
  !!(
    user?.phone &&
    user?.country &&
    user?.state &&
    user?.city
  );

  const documentsCompleted =
  !!(
    user?.documents?.aadhaar &&
    user?.documents?.pan &&
    user?.documents?.resume &&
    user?.documents?.degree
  );

  const visitedPages = JSON.parse(
  localStorage.getItem("visitedPages") || "[]"
);

const workspaceCompleted =
  user?.workspaceCompleted || false;

  
  const securityCompleted = user?.securityCompleted || false;

const guideOpened = user?.guideOpened || false;

useEffect(() => {
  const completedTasks = [];

  if (profileCompleted) {
    completedTasks.push(0);
  }

  if (documentsCompleted) {
  completedTasks.push(1);
} 

if (workspaceCompleted) {
  completedTasks.push(2);
}

if (securityCompleted) {
  completedTasks.push(3);
}

  setDone(completedTasks);
}, [profileCompleted , documentsCompleted , workspaceCompleted , securityCompleted]);



  const items = [
    ...tasks,
  
    {
  name: "Complete Security Basics",
  category: "SECURITY",
  due: "Oct 16",
  done: false,
  },
 
  ];



  return (
    <section className="module-page">
      <div className="module-heading">
        <div>
          <p className="workspace-eyebrow">YOUR CHECKLIST</p>
          <h1>Your tasks</h1>
          <p>Small steps, a confident start.</p>
        </div>
        <span className="module-count">
          {items.length - done.length} remaining
        </span>
      </div>
      <div className="module-task-list">
        {items.map((item, index) => (
           
           <div
       className="module-task-row"
        key={item.name}
          >
            <span
              className={`task-check${done.includes(index) ? " is-done" : ""}`}
            >
              {done.includes(index) ? "✓" : ""}
            </span>
            <span className="module-task-copy">
              <strong className={done.includes(index) ? "task-finished" : ""}>
                {item.name}
              </strong>
              <small>{item.category}</small>
            </span>

            <span className="task-date">
              {done.includes(index) ? "Complete" : item.due}
            </span>

            {item.name === "Complete Security Basics" &&
                 !securityCompleted && (
                <div style={{ marginTop: "10px" }}>
                {!guideOpened ? (
  <button
    className="text-action"
    type="button"
     onClick={async () => {
  const storedUser = JSON.parse(
    localStorage.getItem("onboardx-user")
  );

 const response = await axios.put(
  `http://localhost:5000/api/auth/profile/${storedUser.email}`,
  {
    guideOpened: true,
  }
);
console.log("API RESPONSE", response.data);

setUser(response.data.user);

window.open("/pdf/guide.pdf", "_blank");
}}

  >
    Read Guide
  </button>
) : (
  <button
    className="text-action"
    type="button"
   onClick={async () => {
  const storedUser = JSON.parse(
    localStorage.getItem("onboardx-user")
  );

const response = await axios.put(
  `http://localhost:5000/api/auth/profile/${storedUser.email}`,
  {
    securityCompleted: true,
  }
);

setUser(response.data.user);
}}
  >
    I Have Read This Guide
  </button>
)}
             </div>
           )}
          </div>
        ))}
      </div>
    </section>
  );
}
function GoalNotes({ task, user, setUser }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const openNotes = () => {
    const latestTask = user?.personalTasks?.find(
      (item) => item._id === task._id
    );

    setDraft(latestTask?.note || "");
    setError("");
    setOpen(true);
  };

  const saveNotes = async (event) => {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");

    try {
      if (!user?.email || !task?._id) {
        throw new Error("User or goal details are unavailable.");
      }

      const profilePath =
        `/api/auth/profile/${encodeURIComponent(user.email)}`;

      const config = {
        baseURL: "http://localhost:5000",
      };

      // Read current saved goals before updating this goal's note.
      const latestResponse = await axios.get(profilePath, config);
      const latestUser =
        latestResponse.data.user || latestResponse.data;

      if (!Array.isArray(latestUser.personalTasks)) {
        throw new Error("Could not load your saved goals.");
      }

      const goalExists = latestUser.personalTasks.some(
        (item) => item._id === task._id
      );

      if (!goalExists) {
        throw new Error("This goal no longer exists.");
      }

      const updatedTasks = latestUser.personalTasks.map((item) =>
        item._id === task._id
          ? { ...item, note: draft }
          : item
      );

      const response = await axios.put(
        profilePath,
        { personalTasks: updatedTasks },
        config
      );

      const savedUser = response.data.user;
      const savedGoal = savedUser?.personalTasks?.find(
        (item) => item._id === task._id
      );

      if (!savedGoal || savedGoal.note !== draft) {
        throw new Error(
          "The server did not save the note. Check the note schema field and restart the backend."
        );
      }

      setUser(savedUser);

      localStorage.setItem(
        "onboardx-user",
        JSON.stringify(savedUser)
      );

      setOpen(false);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          error.message ||
          "Could not save notes."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <strong
  role="button"
  tabIndex={0}
  onClick={openNotes}
  onKeyDown={(event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openNotes();
    }
  }}
  style={{ cursor: "pointer" }}
>
  {task.title}
</strong>
      {open && (
        <div
          role="presentation"
          onClick={() => {
            if (!saving) setOpen(false);
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 2000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            background: "rgba(25, 20, 40, 0.35)",
            backdropFilter: "blur(4px)",
          }}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-label={`Notes for ${task.title}`}
            onSubmit={saveNotes}
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "480px",
              maxHeight: "85vh",
              overflowY: "auto",
              boxSizing: "border-box",
              padding: "24px",
              borderRadius: "20px",
              border: "1px solid #e9e3f1",
              background: "#fff",
              color: "#332b43",
              boxShadow: "0 24px 70px rgba(25, 20, 40, 0.18)",
            }}
          >
            <h2 style={{ margin: "0 0 8px", fontSize: "20px" }}>
              {task.title}
            </h2>

            <p
              style={{
                margin: "0 0 18px",
                color: "#81768f",
                fontSize: "13px",
              }}
            >
              Keep your learning notes and next steps here.
            </p>

            <textarea
              autoFocus
              aria-label="Goal notes"
              value={draft}
              disabled={saving}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Write your notes..."
              style={{
                display: "block",
                width: "100%",
                minHeight: "160px",
                boxSizing: "border-box",
                resize: "vertical",
                padding: "14px",
                border: "1px solid #e4ddec",
                borderRadius: "12px",
                background: "#faf8fd",
                color: "#332b43",
                font: "inherit",
                lineHeight: "1.6",
              }}
            />

            {error && (
              <p role="alert" style={{ color: "#b42318", fontSize: "13px" }}>
                {error}
              </p>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                marginTop: "18px",
              }}
            >
              <button
                type="button"
                disabled={saving}
                onClick={() => setOpen(false)}
                style={{
                  width: "auto",
                  padding: "9px 15px",
                  border: "1px solid #e4ddec",
                  borderRadius: "9px",
                  background: "#fff",
                  color: "#655a74",
                  cursor: "pointer",
                }}
              >
                Close
              </button>

              <button
                type="submit"
                disabled={saving}
                style={{
                  width: "auto",
                  padding: "9px 15px",
                  border: "none",
                  borderRadius: "9px",
                  background: "#332b43",
                  color: "#fff",
                  cursor: saving ? "wait" : "pointer",
                }}
              >
                {saving ? "Saving..." : "Save Notes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}


function GoalNotePreview({ note }) {
  const [expanded, setExpanded] = useState(false);

  if (!note?.trim()) return null;

  return (
    <div className="growth-note-preview">
      <button
        type="button"
        className="growth-note-toggle"
        aria-expanded={expanded}
        onClick={() => setExpanded((previous) => !previous)}
      >
        <span aria-hidden="true">
          {expanded ? "▾" : "▸"}
        </span>

        {expanded ? "Hide notes" : "View notes"}
      </button>

      {expanded && (
        <div className="growth-note-content">
          {note}
        </div>
      )}
    </div>
  );
}

function GrowthTrackModule({ user, setUser }) {
  const [goal, setGoal] = useState("");
  const [showInput, setShowInput] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const goals = user?.personalTasks || [];

  const saveTasks = async (updatedTasks) => {
    if (!user?.email) {
      throw new Error("User details unavailable. Please log in again.");
    }

    const response = await axios.put(
      `http://localhost:5000/api/auth/profile/${encodeURIComponent(user.email)}`,
      {
        personalTasks: updatedTasks,
      }
    );

    const updatedUser = response.data.user;

    if (!updatedUser) {
      throw new Error("The server did not return updated user details.");
    }

    setUser(updatedUser);

    localStorage.setItem(
      "onboardx-user",
      JSON.stringify(updatedUser)
    );
  };

  const handleSaveGoal = async () => {
    const title = goal.trim();

    if (!title || saving) return;

    setSaving(true);
    setError("");

    try {
      const updatedTasks = [
        ...goals,
        {
          title,
          completed: false,
        },
      ];

      await saveTasks(updatedTasks);

      setGoal("");
      setShowInput(false);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          error.message ||
          "Could not save goal."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleGoal = async (index) => {
  if (saving) return;

  const task = goals[index];

  if (!task?._id || !user?.email) {
    setError("Goal details are unavailable. Reopen Growth Track.");
    return;
  }

  setSaving(true);
  setError("");

  try {
    if (task.completed) {
      // Uncheck the goal without removing earned activity dates.
      const updatedTasks = goals.map((item, taskIndex) =>
        taskIndex === index
          ? { ...item, completed: false }
          : item
      );

      await saveTasks(updatedTasks);
    } else {
      // Complete the goal and record today's activity on the backend.
      const response = await axios.put(
        `/api/auth/growth-goals/${encodeURIComponent(
          user.email
        )}/${encodeURIComponent(task._id)}/complete`,
        {},
        {
          baseURL: "http://localhost:5000",
        }
      );

      const updatedUser = response.data.user;

      if (!updatedUser) {
        throw new Error("The server did not return updated user details.");
      }

      setUser(updatedUser);

      localStorage.setItem(
        "onboardx-user",
        JSON.stringify(updatedUser)
      );
    }
  } catch (error) {
    setError(
      error.response?.data?.message ||
        error.message ||
        "Could not update goal."
    );
  } finally {
    setSaving(false);
  }
};

  const handleDeleteGoal = async (index) => {
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      const updatedTasks = goals.filter(
        (_, taskIndex) => taskIndex !== index
      );

      await saveTasks(updatedTasks);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          error.message ||
          "Could not delete goal."
      );
    } finally {
      setSaving(false);
    }
  };

  
  const [streakNow, setStreakNow] = useState(() => Date.now());

useEffect(() => {
  const timer = window.setInterval(() => {
    setStreakNow(Date.now());
  }, 60000);

  return () => window.clearInterval(timer);
}, []);

const getGrowthStreak = () => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(streakNow));

  const getPart = (type) =>
    parts.find((part) => part.type === type).value;

  const today = [
    getPart("year"),
    getPart("month"),
    getPart("day"),
  ].join("-");

  const activityDates = new Set(
    user?.growthActivityDates || []
  );

  const previousDay = (dateKey) => {
    const date = new Date(`${dateKey}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() - 1);
    return date.toISOString().slice(0, 10);
  };

  let cursor = activityDates.has(today)
    ? today
    : previousDay(today);

  let currentStreak = 0;

  while (activityDates.has(cursor)) {
    currentStreak += 1;
    cursor = previousDay(cursor);
  }

  return {
    currentStreak,
    activeToday: activityDates.has(today),
  };
};

const { currentStreak, activeToday } = getGrowthStreak();

 return (
  <section className="module-page">
    <div
      className="module-heading"
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "20px",
        width: "100%",
      }}
    >
      <div>
        <p className="workspace-eyebrow">
          PERSONAL GROWTH
        </p>

        <h1>Growth Track</h1>

        <p>
          Set goals, track learning and celebrate achievements.
        </p>
      </div>

      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          flexShrink: 0,
          gap: "8px",
          marginLeft: "auto",
          padding: "9px 15px",
          borderRadius: "999px",
          background: "rgba(245, 158, 11, 0.08)",
          border: "1px solid rgba(245, 158, 11, 0.22)",
          color: "inherit",
          fontSize: "13px",
          lineHeight: "1.4",
          whiteSpace: "nowrap",
        }}
        title={
          activeToday
            ? "You completed a goal today."
            : "Complete a goal today to keep your streak going."
        }
      >
        <span aria-hidden="true">🔥</span>

        <strong>
          {currentStreak} {currentStreak === 1 ? "day" : "days"}
        </strong>

       
      </div>
    </div>

      <div className="workspace-panel">
        <div className="panel-heading">
          <div>
            <h2
              style={{
                margin: 0,
                whiteSpace: "nowrap",
              }}
            >
              🎯 Current Goals
            </h2>
          </div>

          <button
            type="button"
            className="text-action"
            disabled={saving}
            onClick={() => {
              setShowInput((previous) => !previous);
              setError("");
            }}
          >
            {showInput ? "Hide" : "+ Add Goal"}
          </button>
        </div>

        {error && (
          <p
            role="alert"
            style={{
              color: "#dc2626",
              marginTop: "12px",
              fontSize: "14px",
            }}
          >
            {error}
          </p>
        )}

        {showInput && (
          <div
            style={{
              marginTop: "20px",
              padding: "14px",
              background: "#ffffff",
              border: "1px solid #edf2f7",
              borderRadius: "18px",
              maxWidth: "650px",
              boxShadow: "0 8px 20px rgba(15, 23, 42, 0.06)",
            }}
          >
            <input
              type="text"
              value={goal}
              placeholder="What would you like to achieve?"
              aria-label="Goal title"
              disabled={saving}
              onChange={(event) => setGoal(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  handleSaveGoal();
                }
              }}
              style={{
                width: "100%",
                padding: "14px 16px",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
                fontSize: "15px",
                background: "#f8fafc",
                boxSizing: "border-box",
              }}
            />

            <button
              type="button"
              onClick={handleSaveGoal}
              disabled={saving || !goal.trim()}
              className="text-action"
              style={{
                marginTop: "14px",
                padding: "10px 16px",
                borderRadius: "10px",
              }}
            >
              {saving ? "Saving..." : "Save Goal"}
            </button>
          </div>
        )}

        {goals.length > 0 ? (
          goals.map((task, index) => (
            <div
              key={task._id || index}
              className="task-preview-row"
              style={{
                marginTop: "12px",
                display: "flex",
                alignItems: "center",
              }}
            >
              <span
                className={`task-check${
                  task.completed ? " is-done" : ""
                }`}
                role="checkbox"
                aria-checked={Boolean(task.completed)}
                aria-label={`Mark ${task.title} as ${
                  task.completed ? "in progress" : "completed"
                }`}
                aria-disabled={saving}
                tabIndex={saving ? -1 : 0}
                style={{
                  cursor: saving ? "default" : "pointer",
                }}
                onClick={() => handleToggleGoal(index)}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" ||
                    event.key === " "
                  ) {
                    event.preventDefault();
                    handleToggleGoal(index);
                  }
                }}
              >
                {task.completed ? "✓" : ""}
              </span>

              <span>
               <GoalNotes task={task} user={user} setUser={setUser} />
                <GoalNotePreview note={task.note} />

                <small>
                  {task.completed
                    ? "Completed"
                    : "In Progress"}
                </small>

                <small
                  role="button"
                  aria-label={`Delete ${task.title}`}
                  aria-disabled={saving}
                  tabIndex={saving ? -1 : 0}
                  onClick={() => handleDeleteGoal(index)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" ||
                      event.key === " "
                    ) {
                      event.preventDefault();
                      handleDeleteGoal(index);
                    }
                  }}
                  style={{
                    color: "#94a3b8",
                    cursor: saving ? "default" : "pointer",
                    marginTop: "4px",
                    display: "block",
                  }}
                >
                  Delete
                </small>
              </span>
            </div>
          ))
        ) : (
          !showInput && (
            <div
              className="task-preview-row"
              style={{ marginTop: "20px" }}
            >
              <span className="task-check"></span>

              <span>
                <strong>No goals added yet</strong>

                <small>
                  Click "+ Add Goal" to create your first goal.
                </small>
              </span>
            </div>
          )
        )}
      </div>
    </section>
  );
}

function AssignTasksModule() {
  const [taskTitle, setTaskTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [interns, setInterns] = useState([]);
  const [selectedIntern, setSelectedIntern] = useState("");
  const [assignedTasks, setAssignedTasks] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [shadowTasks, setShadowTasks] = useState([]);

  const fetchInterns = async () => {
    try {
      const response = await axios.get(
        "http://localhost:5000/api/auth/interns"
      );

      setInterns(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error(error);
      setErrorMessage("Unable to load interns. Please try again.");
    }
  };

  const fetchAssignedTasks = async () => {
    try {
      const response = await axios.get(
        "http://localhost:5000/api/auth/interns"
      );
      const allTasks = [];

      (Array.isArray(response.data) ? response.data : []).forEach((intern) => {
        (intern.assignedTasks || []).forEach((task) => {
         allTasks.push({
  ...task,
  email: intern.email,
  internName:
    intern.fullName ||
    intern.name ||
    intern.email,
  fetchOrder: allTasks.length,
});
        });
      });
      setAssignedTasks(allTasks);
    } catch (error) {
      console.error(error);
      setErrorMessage("Unable to load assigned tasks. Please try again.");
    }
  };

  const visibleTasks = useMemo(() => {
    const getCreatedTime = (task) => {
      for (const value of [task.createdAt, task.assignedAt, task.timestamp]) {
        const time = value ? new Date(value).getTime() : NaN;
        if (Number.isFinite(time)) return time;
      }

      const id = String(task._id || task.id || "");
      if (/^[a-f\d]{24}$/i.test(id)) {
        return parseInt(id.slice(0, 8), 16) * 1000;
      }

      return null;
    };

    const query = searchQuery.trim().toLocaleLowerCase();

    return assignedTasks
      .filter((task) => {
        if (!query) return true;
        return `${task.internName || ""} ${task.title || ""}`
          .toLocaleLowerCase()
          .includes(query);
      })
      .slice()
      .sort((a, b) => {
        const aTime = getCreatedTime(a);
        const bTime = getCreatedTime(b);

        if (aTime !== null && bTime !== null) return bTime - aTime;
        if (aTime !== null) return -1;
        if (bTime !== null) return 1;
        return b.fetchOrder - a.fetchOrder;
      });
  }, [assignedTasks, searchQuery]);

  useEffect(() => {
    fetchInterns();
    fetchAssignedTasks();
  }, []);

  const handleEdit = (task) => {
     console.log(task);
  setIsEditing(true);
  setEditingTask(task);

  setSelectedIntern(task.email);
  setTaskTitle(task.title);
  setDueDate(task.dueDate);
  setShowForm(true);};

  const handleDelete = async (task) => {
  try {
    await axios.delete(
      `http://localhost:5000/api/auth/delete-task/${task.email}/${task._id}`
    );

    await fetchAssignedTasks();
  } catch (error) {
    console.error(error);
    alert("Failed to delete task");
  }
};


  const handleAssignTask = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setErrorMessage("");

    try {
      await axios.post(
        "http://localhost:5000/api/auth/assign-task",
        {
          email: selectedIntern,
          title: taskTitle,
          dueDate,
        }
      );

      await fetchAssignedTasks();
      setTaskTitle("");
      setDueDate("");
      setSelectedIntern("");
     
    } catch (error) {
      console.error(error);
      setErrorMessage("Unable to assign task. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const fetchShadowTasks = async () => {
  try {

    const response = await axios.get(
      "http://localhost:5000/api/auth/shadow"
    );

    setShadowTasks(response.data.data);

  } catch (error) {
    console.log(error);
  }
};

  return (
    <section className="module-page">
      <div className="module-heading">
        <div>
          <p className="workspace-eyebrow">TASK ASSIGNMENT</p>
          <h1>Assign Tasks</h1>
          <p>Create and assign tasks to interns.</p>
        </div>
        <button
          type="button"
          className="text-action"
          onClick={() => setShowForm(true)}
        >
          + Assign Task
        </button>
      </div>

      <div className="workspace-panel assign-tasks-panel">
        {showForm && (
          <form onSubmit={handleAssignTask}>
            <h2>Assign Task Form</h2>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "12px",
                marginBottom: "14px",
              }}
            >
              <label>
                Select Intern
                <select
                  required
                  value={selectedIntern}
                  onChange={(event) => setSelectedIntern(event.target.value)}
                  className="hr-search"
                  style={{ display: "block", width: "100%", marginTop: "6px" }}
                >
                  <option value="">Select Intern</option>
                  {interns.map((intern) => (
                    <option key={intern._id} value={intern.email}>
                      {intern.fullName || intern.name || intern.email}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Task Title
                <input
                  required
                  type="text"
                  placeholder="Task Title"
                  className="hr-search"
                  value={taskTitle}
                  onChange={(event) => setTaskTitle(event.target.value)}
                  style={{ display: "block", width: "100%", marginTop: "6px" }}
                />
              </label>
              <label>
                Due Date
                <input
                  required
                  type="date"
                  className="hr-search"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                  style={{ display: "block", width: "100%", marginTop: "6px" }}
                />
              </label>
            </div>
            <button type="submit" className="text-action" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Task"}
            </button>
            <button
              type="button"
              className="text-action"
              onClick={() => setShowForm(false)}
              disabled={isSaving}
              style={{ marginLeft: "16px" }}
            >
              Cancel
            </button>
          </form>
        )}

        {errorMessage && (
          <p role="alert" style={{ color: "#b42318", marginTop: "12px" }}>
            {errorMessage}
          </p>
        )}

        <div
          className="assigned-tasks-section"
          style={{
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
            marginTop: showForm ? "24px" : 0,
          }}
        >
          <h2>Assigned Tasks ({assignedTasks.length})</h2>
          <label style={{ display: "block", margin: "10px 0 12px" }}>
            <span style={{ display: "block", marginBottom: "6px" }}>
              Search tasks
            </span>
            <input
              type="search"
              className="hr-search"
              placeholder="Search by intern or task title"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              aria-label="Search tasks by intern name or task title"
              style={{ width: "min(100%, 360px)" }}
            />
          </label>
          <div className="task-table-wrapper">
            <table className="hr-table assign-tasks-table">
              <thead>
                <tr>
                  <th scope="col">Intern</th>
                  <th scope="col">Task</th>
                  <th scope="col">Due Date</th>
                  <th scope="col">Status</th>
                  
                </tr>
              </thead>
              <tbody>
                {visibleTasks.length > 0 ? (
                  visibleTasks.map((task, index) => (
                 <tr
  key={
    task._id ||
    `${task.internName}-${task.title}-${task.fetchOrder ?? index}`
  }
>
  <td>{task.internName}</td>
  <td>{task.title}</td>
  <td>{task.dueDate}</td>
  <td>{task.status || "Pending"}</td>

 <td
  style={{
    display: "flex",
    gap: "8px",
  }}
>
  <button
    className="text-action"
    onClick={() => handleEdit(task)}
  >
    Edit
  </button>

  <button
    className="text-action"
    style={{
      color: "red",
    }}
    onClick={() => handleDelete(task)}
  >
    Delete
  </button>
</td>


</tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4">
                      {assignedTasks.length
                        ? "No tasks match your search."
                        : "No tasks assigned yet."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}

function SettingsModule({ theme, setTheme }) {
  const choices = [
    { id: "light", name: "Light", detail: "Bright, calm workspace" },
    { id: "dark", name: "Dark", detail: "Low-glare surfaces" },
    { id: "soft", name: "Soft", detail: "A warmer, gentle palette" },
  ];

  return (
    <section className="module-page">
      <div className="module-heading">
        <div>
          <p className="workspace-eyebrow">PREFERENCES</p>
          <h1>Workspace settings</h1>
          <p>Make OnboardX feel right for your workday.</p>
        </div>
      </div>

      <section className="settings-panel">
        <div className="theme-choice-grid">
          {choices.map((choice) => (
            <button
              key={choice.id}
              type="button"
              className={`theme-choice ${
                theme === choice.id ? "is-selected" : ""
              }`}
              onClick={() => {
                setTheme(choice.id);
                localStorage.setItem("onboardx-theme", choice.id);
              }}
            >
              <strong>{choice.name}</strong>
              <small>{choice.detail}</small>
            </button>
          ))}
        </div>
      </section>
    </section>
  );
}

function ActivityModule({user}) {

   const [interns, setInterns] = useState([]);

  const documentCount = Object.values(
  user?.documents || {}
).filter(Boolean).length;

const goalsCount =
  user?.personalTasks?.length || 0;

const getCurrentStreak = () => {
  const activityDates = user?.growthActivityDates || [];

  if (!activityDates.length) return 0;

  const sorted = [...activityDates].sort();

  let streak = 1;

  for (let i = sorted.length - 1; i > 0; i--) {
    const current = new Date(sorted[i]);
    const previous = new Date(sorted[i - 1]);

    const diff =
      (current - previous) / (1000 * 60 * 60 * 24);

    if (diff === 1) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
};

const currentStreak = getCurrentStreak();

const fetchInterns = async () => {
  try {
    const response = await axios.get(
      "http://localhost:5000/api/auth/all-users"
    );

    const onlyInterns = response.data.users.filter(
      (user) => user.role === "intern"
    );

    setInterns(onlyInterns);
  } catch (error) {
    console.error(error);
  }
};

useEffect(() => {
  fetchInterns();
}, []);

const totalInterns = interns.length;

const verifiedInterns = interns.filter(
  (intern) => {
    const docs = Object.values(
      intern.documents || {}
    );

    return (
      docs.length > 0 &&
      docs.every(
        (doc) => doc?.status === "Verified"
      )
    );
  }
).length;


const documentProgress =
  totalInterns > 0
    ? verifiedInterns / totalInterns
    : 0;

const taskProgress =
  totalInterns > 0
    ? internsWithTasks / totalInterns
    : 0;

const hrProgress = Math.round(
  ((documentProgress +
    taskProgress) /
    2) *
    100
);

const pendingReviews = interns.reduce(
  (count, intern) => {
    const docs = Object.values(
      intern.documents || {}
    );

    return (
      count +
      docs.filter(
        (doc) => doc?.status === "Pending"
      ).length
    );
  },
  0
);



const internsWithTasks = interns.filter(
  (intern) =>
    (intern.assignedTasks || []).length > 0
).length;




const avgProgress =
  totalInterns > 0
    ? Math.round(
        (verifiedInterns / totalInterns) * 100
      )
    : 0;
    <div className="journey-badges"></div>

    const chartData = interns.map((intern) => {
  const docs = Object.values(
    intern.documents || {}
  );

  const uploadedDocs =
    docs.filter((doc) => doc?.url).length;

  const verifiedDocs =
    docs.filter(
      (doc) => doc?.status === "Verified"
    ).length;

  const completedTasks =
    (intern.assignedTasks || []).filter(
      (task) => task.status === "Completed"
    ).length;

  let progress = 0;

  if (uploadedDocs >= 4) progress += 40;
  if (verifiedDocs >= 4) progress += 40;
  if (completedTasks > 0) progress += 20;

  return {
    name: intern.fullName,
    progress,
    uploadedDocs,
    verifiedDocs,
    completedTasks,
  };
});

const profileCompleted =
  !!(
    user?.phone &&
    user?.country &&
    user?.state &&
    user?.city
  );

const documentsCompleted =
  !!(
    user?.documents?.aadhaar &&
    user?.documents?.pan &&
    user?.documents?.resume &&
    user?.documents?.degree
  );

  const updates = [];

if (profileCompleted) {
  updates.push({
    label: "Profile completed",
    detail: "Your onboarding profile is ready",
    time: "Completed",
    color: "marker-green",
  });
}

if (documentsCompleted) {
  updates.push({
    label: "Documents uploaded",
    detail: "Required onboarding documents submitted",
    time: "Done",
    color: "marker-blue",
  });
}

if (user?.securityCompleted) {
  updates.push({
    label: "Security guide completed",
    detail: "Security basics reviewed successfully",
    time: "Done",
    color: "marker-green",
  });
}

if (user?.personalTasks?.length > 0) {
  updates.push({
    label: "Growth Track started",
    detail: "Learning goals and notes are being tracked",
    time: "Active",
    color: "marker-amber",
  });
}

if (currentStreak > 0) {
  updates.push({
    label: "Growth streak active",
    detail: `Current streak: ${currentStreak} day${currentStreak > 1 ? "s" : ""}`,
    time: "🔥",
    color: "marker-green",
  });
}

  return (
    <section className="module-page insights-page">
      <div className="module-heading">
        <div>
            <p className="panel-eyebrow">
  ONBOARDING INSIGHTS
</p>

<h2>Onboarding Insights</h2>

<p>
Monitor intern onboarding progress, pending reviews and team activities.
</p>


</div>
</div>


<div className="workspace-panel onboarding-chart-panel">
  <h2>Intern Onboarding Progress</h2>

  <div className="onboarding-chart-scroll">
    <div
      className="onboarding-chart"
      style={{ height: `${Math.max(240, chartData.length * 50 + 32)}px` }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 12, right: 42, left: 4, bottom: 12 }}
        >
          <XAxis
            type="number"
            domain={[0, 100]}
            tickFormatter={(value) => `${value}%`}
            tick={{ fontSize: 10, fill: "var(--ws-muted)" }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={112}
            tick={{ fontSize: 11, fill: "var(--ws-secondary)" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip content={<InternProgressTooltip />} cursor={false} />
          <Bar
            dataKey="progress"
            fill="var(--ws-blue)"
            background={{ fill: "var(--ws-blue-soft)" }}
            radius={[0, 8, 8, 0]}
            barSize={18}
          >
            <LabelList
              dataKey="progress"
              position="right"
              formatter={(value) => `${value}%`}
              fill="var(--ws-secondary)"
              fontSize={10}
              fontWeight={700}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  </div>
</div>
      
      <div className="activity-module-list">
        {updates.map((item) => (
          <div className="activity-module-row" key={item.label}>
            <span className={`activity-marker ${item.color}`} />
            <span>
              <strong>{item.label}</strong>
              <small>{item.detail}</small>
            </span>
            <time>{item.time}</time>
            
          </div>
        ))}
      </div>
    </section>
  );
}

function ManagerDashboard({
  theme,
  setTheme,
  profilePic,
  setProfilePic,
  selectedAvatar,
  setSelectedAvatar,
  user,
  setUser,

}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);

  const [currentTime, setCurrentTime] = useState(() => new Date());

useEffect(() => {
  const timer = window.setInterval(() => {
    setCurrentTime(new Date());
  }, 1000);

  return () => window.clearInterval(timer);
}, []);

const currentDateLabel = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
}).format(currentTime);

const currentTimeLabel = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
}).format(currentTime);


  const role =
    location.state?.role || localStorage.getItem("onboardx-role") || "intern";
  const displayRole =
    role === "hr"
      ? "HR"
      : role === "it"
        ? "IT"
        : role === "manager"
          ? "Manager"
          : "Intern";
  const displayName =
    user?.fullName || user?.name || user?.email || "Your account";
const activeModule = useMemo(() => {
  const matchedModule = modules.find(
    (module) => module.path === location.pathname
  );

  if (matchedModule) {
    return matchedModule.id;
  }

  if (
    location.pathname === "/activity" ||
    location.pathname === "/hr-dashboard/insights"
  ) {
    return "activity";
  }

  return "dashboard";
}, [location.pathname]);

  useEffect(() => {
  const visitedPages = JSON.parse(
    localStorage.getItem("visitedPages") || "[]"
  );

  if (!visitedPages.includes(activeModule)) {
    visitedPages.push(activeModule);

    localStorage.setItem(
      "visitedPages",
      JSON.stringify(visitedPages)
    );
  }
}, [activeModule]);


useEffect(() => {
  const requiredPages = [
    "dashboard",
    "profile",
    "documents",
  ];

  const visitedPages = JSON.parse(
    localStorage.getItem("visitedPages") || "[]"
  );

  const completed = requiredPages.every((page) =>
    visitedPages.includes(page)
  );

  if (completed && !user?.workspaceCompleted) {
    const updateWorkspace = async () => {
      const storedUser = JSON.parse(
        localStorage.getItem("onboardx-user")
      );

      await axios.put(
        `http://localhost:5000/api/auth/profile/${storedUser.email}`,
        {
          workspaceCompleted: true,
        }
      );

      window.location.reload();
    };

    updateWorkspace();
  }
}, [activeModule, user]);


  const activeLabel =
    activeModule === "activity"
      ? "Onboarding Insights"
      : modules.find((module) => module.id === activeModule)?.label ||
        "Dashboard";
  const goTo = (path) => {
    navigate(path, { state: { role } });
    setAvatarMenuOpen(false);
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
      const storedUser = JSON.parse(localStorage.getItem("onboardx-user"));

      const formData = new FormData();

      formData.append("profilePic", file);

      const response = await axios.post(
        `http://localhost:5000/api/auth/upload-profile-pic/${storedUser.email}`,
        formData,
      );

      const imageUrl = `http://localhost:5000/uploads/${response.data.profilePic}`;

      setProfilePic(imageUrl);

      setAvatarMenuOpen(false);
    } catch (error) {
      console.error("Profile picture upload failed:", error);
    }
  };
  return (
    <div className={`onboard-workspace theme-${theme}`}>
      <aside className="workspace-sidebar">
        <button
          className="workspace-brand"
          type="button"
          onClick={() => goTo("/employee-dashboard")}
        >
          <span className="workspace-brand-mark">OX</span>
          <span>
            OnboardX<small>PEOPLE WORKSPACE</small>
          </span>
        </button>
        <div className="sidebar-person">
          <div className="sidebar-avatar-wrap">
            <button
              type="button"
              className="sidebar-avatar"
              onClick={() => setAvatarMenuOpen((open) => !open)}
              aria-label="Change profile photo"
            >
              {profilePic ? <img src={profilePic} alt="" /> : selectedAvatar}
            </button>

            {avatarMenuOpen && (
              <div className="avatar-menu">
                <p>Profile Photo</p>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 60px)",
                    justifyContent: "center",
                    gap: "10px",
                    marginBottom: "15px",
                  }}
                >
                  {["👨‍💼", "👩‍💼", "🧑‍💻", "👨‍🔧", "👩‍🎓", "👨‍🚀"].map(
                    (avatar) =>
                      (
                        <button
                          key={avatar}
                          type="button"
                          className="avatar-option"
                          onClick={async () => {
                            try {
                              const storedUser = JSON.parse(
                                localStorage.getItem("onboardx-user"),
                              );

                              await axios.put(
                                `http://localhost:5000/api/auth/profile/${storedUser.email}`,
                                {
                                  selectedAvatar: avatar,
                                  profilePic: "",
                                },
                              );

                              setProfilePic(null);
                              setSelectedAvatar(avatar);
                              setAvatarMenuOpen(false);
                            } catch (error) {
                              console.error(error);
                            }
                          }}
                        >
                          {avatar}
                        </button>
                      )
                  )}
                </div>

                <label>
                  <span>Upload Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setProfilePic(null);
                    setSelectedAvatar("👨‍💼");
                    setAvatarMenuOpen(false);
                  }}
                >
                  Reset Avatar
                </button>
              </div>
            )}
          </div>

          <div className="sidebar-person-copy">
            <strong>{displayName}</strong>
            <span>{displayRole} workspace</span>
          </div>
          <span className="person-presence" aria-label="Online" />
        </div>
        <nav className="workspace-nav" aria-label="Workspace navigation">
          <p className="nav-label">WORKSPACE</p>
          {modules.map((module) => (
            <button
              type="button"
              key={module.id}
              className={`workspace-nav-item${activeModule === module.id ? " is-active" : ""}`}
              onClick={() => goTo(module.path)}
              aria-current={activeModule === module.id ? "page" : undefined}
            >
              <Icon name={module.icon} />
              <span>{module.label}</span>
              {module.id === "tasks" && <span className="nav-count">4</span>}
            </button>
          ))}
        </nav>
        <footer className="sidebar-footer">
          <div className="sidebar-secure">
            <span>✓</span>
            <span>
              <strong>Secure workspace</strong>
              <small>Your data is protected</small>
            </span>
          </div>
          <span className="sidebar-version">ONBOARDX · 2026</span>
        </footer>
      </aside>

      <main className="workspace-main">
        <header className="workspace-topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span>/</span>
            <strong>{activeLabel}</strong>
          </div>
          <div className="topbar-actions">
           <span
  className="topbar-date"
  style={{
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    gap: "3px",
    whiteSpace: "nowrap",
  }}
>
  <span>{currentDateLabel}</span>

  <span style={{ fontSize: "12px", opacity: 0.75 }}>
    {currentTimeLabel} IST
  </span>
</span>

            <button
              className="topbar-help"
              type="button"
              onClick={() => goTo("/manager-dashboard/insights")}
              aria-label="Open recent activity"
            >
              <Icon name="bell" />
              <i />
            </button>
            <span className="topbar-divider" />
            <button
              type="button"
              className="topbar-logout"
              onClick={() => {
                localStorage.clear();
                navigate("/");
              }}
            >
              Logout
            </button>
            <button
              className="topbar-identity"
              type="button"
             onClick={() => goTo("/manager-dashboard")}
            >
              <span>
                {profilePic ? <img src={profilePic} alt="" /> : selectedAvatar}
              </span>
              <strong>{displayName}</strong>
            </button>
          </div>
        </header>
        <div className="workspace-content">
          <ModulePage
            section={activeModule}
            role={role}
            user={user}
            setUser={setUser}
            profilePic={profilePic}
            selectedAvatar={selectedAvatar}
            onNavigate={goTo}
            theme={theme}
            setTheme={setTheme}
          />
        </div>
      </main>
    </div>
  );
}

export default ManagerDashboard;
