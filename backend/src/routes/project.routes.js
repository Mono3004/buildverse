const router = require("express").Router();
const {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
  assignMentor,
  getProject,
  commitToProject,
  addMember,
} = require("../controllers/project.controller");

router.get("/", getProjects);
router.post("/", createProject);
router.get("/:id", getProject);
router.put("/:id", updateProject);
router.patch("/:id", updateProject);
router.post("/:id/commit", commitToProject);
router.post("/:id/members", addMember);
router.delete("/:id", deleteProject);
router.post("/:id/assign-mentor", assignMentor);

module.exports = router;
