const router = require("express").Router();
const {
  getPosts,
  createPost,
  toggleLike,
  addComment,
  deletePost,
  updatePost,
} = require("../controllers/community.controller");

router.get("/", getPosts);
router.post("/", createPost);
router.post("/:id/like", toggleLike);
router.post("/:id/comments", addComment);
router.put("/:id", updatePost);
router.delete("/:id", deletePost);
// Alias used by the web community page
router.delete("/posts/:id", deletePost);

module.exports = router;
