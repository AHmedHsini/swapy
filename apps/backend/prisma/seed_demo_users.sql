-- Demo users for testing (passwords are bcrypt hashes)
-- admin@gmail.com / admin@2026
-- student1@gmail.com / student@1
-- student2@gmail.com / student@2

INSERT INTO users (id, "firstName", "lastName", email, "passwordHash", role, campus, "reputationScore", "totalPoints", "createdAt", "updatedAt")
VALUES
  (
    'demo-admin-001',
    'Admin', 'Swapy',
    'admin@gmail.com',
    '$2a$12$pewQV4zY4DjC3S3LhWNuousc/xM1HpsfjDEUI9cbCria.smq3OR1C',
    'ADMIN', 'OTHER', 0, 0, now(), now()
  ),
  (
    'demo-student-001',
    'Student', 'One',
    'student1@gmail.com',
    '$2a$12$LKgMulf6BBOhdIAoV.86ke2QV4J0rCV8mO3D0Ydrq51XuHWeXjtdu',
    'STUDENT', 'OTHER', 0, 0, now(), now()
  ),
  (
    'demo-student-002',
    'Student', 'Two',
    'student2@gmail.com',
    '$2a$12$z9DYUcmSuI.NXkVbTDeAn.UA65wIU9PbB9a3iFAd2teECmtRwyjde',
    'STUDENT', 'OTHER', 0, 0, now(), now()
  )
ON CONFLICT (email) DO UPDATE SET
  "firstName" = EXCLUDED."firstName",
  "lastName" = EXCLUDED."lastName",
  "passwordHash" = EXCLUDED."passwordHash",
  role = EXCLUDED.role,
  "updatedAt" = now();
