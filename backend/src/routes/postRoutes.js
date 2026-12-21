import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import auth from "../middleware/auth.js";
import Post from "../models/Post.js";

const router = Router();
const uploadDir = path.resolve("uploads");
fs.mkdirSync(uploadDir, { recursive: true });
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`)
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only JPG, PNG, WEBP or GIF images are allowed."));
  }
});

router.get("/", async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(20, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const [posts, total] = await Promise.all([
      Post.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Post.countDocuments()
    ]);
    res.json({ posts, page, pages: Math.ceil(total / limit), total });
  } catch (error) {
    res.status(500).json({ message: "Could not load posts.", error: error.message });
  }
});

router.post("/", auth, upload.single("image"), async (req, res) => {
  try {
    const text = (req.body.text || "").trim();
    if (!text && !req.file) return res.status(400).json({ message: "Write something or add an image." });
    const image = req.file ? `/uploads/${req.file.filename}` : "";
    const post = await Post.create({
      authorId: req.user._id, username: req.user.name, text, image
    });
    res.status(201).json({ post });
  } catch (error) {
    res.status(400).json({ message: error.message || "Could not create post." });
  }
});

router.post("/:id/like", auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found." });
    const existing = post.likes.findIndex((like) => like.userId.toString() === req.user._id.toString());
    if (existing >= 0) post.likes.splice(existing, 1);
    else post.likes.push({ userId: req.user._id, username: req.user.name });
    await post.save();
    res.json({ likes: post.likes, liked: existing < 0 });
  } catch (error) {
    res.status(500).json({ message: "Could not update like.", error: error.message });
  }
});

router.post("/:id/comments", auth, async (req, res) => {
  try {
    const text = (req.body.text || "").trim();
    if (!text) return res.status(400).json({ message: "Comment cannot be empty." });
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found." });
    post.comments.push({ userId: req.user._id, username: req.user.name, text });
    await post.save();
    res.status(201).json({ comments: post.comments });
  } catch (error) {
    res.status(500).json({ message: "Could not add comment.", error: error.message });
  }
});

export default router;
