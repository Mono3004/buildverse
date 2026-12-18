const { z } = require("zod");

const lesson = z.object({
  title: z.string().min(1),
  duration: z.string().optional(),
  durationMin: z.number().optional(),
  videoUrl: z.string().optional(),
});

exports.createCourse = z.object({
  title: z.string().min(2),
  slug: z.string().optional(),
  level: z.string().optional(),
  summary: z.string().optional(),
  videoUrl: z.string().optional(),
  mentor: z.string().optional(),
  mentorEmail: z.string().optional(),
  email: z.string().optional(),
  lessons: z.array(lesson).optional(),
});
