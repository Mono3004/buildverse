const { Schema, model } = require("mongoose");

const courseSchema = new Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    level: { type: String, enum: ["core", "advanced", "new", "mastery", "Core", "Advanced", "New", "Mastery"], default: "core", set: (v) => (v ? v.toLowerCase() : v) },
    summary: String,
    videoUrl: String,
    lessons: [{ title: String, durationMin: Number, videoUrl: String, duration: String, completed: Boolean }],
    mentor: { type: Schema.Types.Mixed },
    mentorId: { type: Schema.Types.ObjectId, ref: "User" },
    mentorEmail: { type: String, default: "", lowercase: true },
    enrollments: [
      {
        email: { type: String, lowercase: true },
        name: String,
        completedLessons: [{ type: String }],
        enrolledAt: { type: Date, default: Date.now },
      },
    ],

  },
  { timestamps: true },
);

module.exports = model("Course", courseSchema);