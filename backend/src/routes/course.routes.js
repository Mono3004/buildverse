const router = require("express").Router();
const controller = require("../controllers/course.controller");
const validate = require("../middlewares/validate.middleware");
const { createCourse } = require("../validations/course.validation");

router.get("/", controller.list);
router.get("/:slug", controller.getBySlug);
router.post("/", validate(createCourse), controller.create);
router.put("/:id", controller.update);
router.patch("/:id", controller.update);
router.delete("/:id", controller.delete);
router.post("/:id/enroll", controller.enroll);
router.post("/:id/lessons/:lessonId/toggle", controller.toggleLesson);

module.exports = router;
