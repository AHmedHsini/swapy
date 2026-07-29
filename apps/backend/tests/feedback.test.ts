import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";

// ─── helpers ────────────────────────────────────────────────────────────────

const app = createApp();

async function loginAs(email: string, password: string): Promise<{ token: string; id: string }> {
  const res = await request(app)
    .post("/api/auth/login")
    .send({ email, password })
    .expect(200);
  return { token: res.body.accessToken as string, id: res.body.user.id as string };
}

// ─── seed ────────────────────────────────────────────────────────────────────

let studentToken: string;
let adminToken: string;
let studentId: string;
let otherStudentId: string;
let completedTxId: string;
let pendingTxId: string;
let feedbackId: string;
let complaintId: string;

beforeAll(async () => {
  const s1 = await loginAs("student1@gmail.com", "student@1");
  studentToken = s1.token;
  studentId = s1.id;

  const admin = await loginAs("admin@gmail.com", "admin@2026");
  adminToken = admin.token;

  const s2 = await loginAs("student2@gmail.com", "student@2");
  otherStudentId = s2.id;

  // Create a category + listing for the transaction
  const cat = await prisma.category.upsert({
    where: { slug: "test-cat" },
    update: {},
    create: { name: "Test Category", slug: "test-cat" }
  });

  const listing = await prisma.listing.create({
    data: {
      userId: studentId,
      categoryId: cat.id,
      title: "Test Item",
      description: "Testing feedback",
      condition: "GOOD",
      listingType: "SALE",
      location: "Block A"
    }
  });

  // Completed transaction
  const completedTx = await prisma.marketplaceTransaction.create({
    data: {
      listingId: listing.id,
      requesterId: otherStudentId,
      ownerId: studentId,
      transactionType: "SALE",
      status: "COMPLETED",
      completedAt: new Date()
    }
  });
  completedTxId = completedTx.id;

  // Pending (non-completed) transaction
  const pendingTx = await prisma.marketplaceTransaction.create({
    data: {
      listingId: listing.id,
      requesterId: otherStudentId,
      ownerId: studentId,
      transactionType: "SALE",
      status: "REQUESTED"
    }
  });
  pendingTxId = pendingTx.id;
});

// ─── My-Transactions endpoint tests ─────────────────────────────────────────

describe("GET /api/feedback/my-transactions — completed tx for dropdown", () => {
  it("requires authentication", async () => {
    await request(app).get("/api/feedback/my-transactions").expect(401);
  });

  it("returns only completed transactions for the user", async () => {
    const res = await request(app)
      .get("/api/feedback/my-transactions")
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    // All returned must be COMPLETED
    res.body.forEach((tx: { status: string }) => {
      expect(tx.status).toBe("COMPLETED");
    });
    // Pending tx should NOT appear
    const ids = res.body.map((tx: { id: string }) => tx.id);
    expect(ids).not.toContain(pendingTxId);
  });

  it("includes the other party profile (no manual receiver selection needed)", async () => {
    const res = await request(app)
      .get("/api/feedback/my-transactions")
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(200);
    const tx = res.body.find((t: { id: string }) => t.id === completedTxId);
    expect(tx).toBeDefined();
    expect(tx.otherParty).toBeDefined();
    expect(tx.otherParty.id).toBe(otherStudentId);
    expect(tx.otherParty).not.toHaveProperty("passwordHash");
  });

  it("marks feedbackAlreadySubmitted as false initially", async () => {
    const res = await request(app)
      .get("/api/feedback/my-transactions")
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(200);
    const tx = res.body.find((t: { id: string }) => t.id === completedTxId);
    expect(tx.feedbackAlreadySubmitted).toBe(false);
  });
});

// ─── Feedback tests ──────────────────────────────────────────────────────────

describe("POST /api/feedback — create feedback", () => {
  it("requires authentication", async () => {
    await request(app).post("/api/feedback").send({}).expect(401);
  });

  it("rejects feedback on a non-completed transaction", async () => {
    const res = await request(app)
      .post("/api/feedback")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ transactionId: pendingTxId, receiverId: otherStudentId, rating: 4 })
      .expect(400);
    expect(res.body.error.message).toMatch(/completed/i);
  });

  it("rejects invalid rating (out of range)", async () => {
    await request(app)
      .post("/api/feedback")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ transactionId: completedTxId, receiverId: otherStudentId, rating: 6 })
      .expect(422);
  });

  it("rejects rating 0 (below minimum)", async () => {
    await request(app)
      .post("/api/feedback")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ transactionId: completedTxId, receiverId: otherStudentId, rating: 0 })
      .expect(422);
  });

  it("creates feedback — transaction and receiver resolved automatically from my-transactions", async () => {
    // Simulate what the frontend does: get my-transactions, pick one, post
    const txRes = await request(app)
      .get("/api/feedback/my-transactions")
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(200);

    const tx = txRes.body.find((t: { id: string }) => t.id === completedTxId);
    expect(tx).toBeDefined();
    expect(tx.feedbackAlreadySubmitted).toBe(false);

    // Frontend reads transactionId and otherParty.id from the response — no manual entry
    const res = await request(app)
      .post("/api/feedback")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        transactionId: tx.id,           // set by app, not typed by user
        receiverId: tx.otherParty.id,    // set by app, not typed by user
        rating: 5,
        comment: "Great transaction!"
      })
      .expect(201);

    feedbackId = res.body.id;
    expect(res.body.rating).toBe(5);
    expect(res.body.senderId).toBe(studentId);
    expect(res.body.receiverId).toBe(otherStudentId);
    expect(res.body.sender).toBeDefined();
    expect(res.body.receiver).toBeDefined();
  });

  it("marks feedbackAlreadySubmitted as true after feedback created", async () => {
    const res = await request(app)
      .get("/api/feedback/my-transactions")
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(200);
    const tx = res.body.find((t: { id: string }) => t.id === completedTxId);
    expect(tx.feedbackAlreadySubmitted).toBe(true);
  });

  it("prevents duplicate feedback for same transaction", async () => {
    const res = await request(app)
      .post("/api/feedback")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ transactionId: completedTxId, receiverId: otherStudentId, rating: 3 })
      .expect(409);
    expect(res.body.error.message).toMatch(/already submitted/i);
  });

  it("rejects non-participant submitting feedback", async () => {
    await request(app)
      .post("/api/feedback")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ transactionId: completedTxId, receiverId: otherStudentId, rating: 3 })
      .expect(403);
  });
});

describe("GET /api/feedback/sent — sent feedback", () => {
  it("requires authentication", async () => {
    await request(app).get("/api/feedback/sent").expect(401);
  });

  it("returns sent feedbacks", async () => {
    const res = await request(app)
      .get("/api/feedback/sent")
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0].senderId).toBe(studentId);
  });
});

describe("GET /api/feedback/received — received feedback", () => {
  it("returns received feedbacks for the other student", async () => {
    const { token: s2Token } = await loginAs("student2@gmail.com", "student@2");

    const res = await request(app)
      .get("/api/feedback/received")
      .set("Authorization", `Bearer ${s2Token}`)
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.some((f: { receiverId: string }) => f.receiverId === otherStudentId)).toBe(true);
  });
});

describe("GET /api/feedback/:id — feedback detail", () => {
  it("returns feedback detail for participant", async () => {
    const res = await request(app)
      .get(`/api/feedback/${feedbackId}`)
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(200);
    expect(res.body.id).toBe(feedbackId);
  });

  it("denies access to non-participant", async () => {
    await request(app)
      .get(`/api/feedback/${feedbackId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(403);
  });
});

describe("GET /api/feedback/users/search — user search", () => {
  it("requires authentication", async () => {
    await request(app).get("/api/feedback/users/search?q=student").expect(401);
  });

  it("returns matching users by first name", async () => {
    const res = await request(app)
      .get("/api/feedback/users/search?q=Student")
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0]).toHaveProperty("firstName");
    expect(res.body[0]).toHaveProperty("lastName");
    expect(res.body[0]).not.toHaveProperty("passwordHash");
  });

  it("returns users matching by last name", async () => {
    const res = await request(app)
      .get("/api/feedback/users/search?q=One")
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(200);
    expect(res.body.some((u: { lastName: string }) => u.lastName === "One")).toBe(true);
  });
});

// ─── Complaint tests ─────────────────────────────────────────────────────────

describe("POST /api/complaints — create complaint", () => {
  it("requires authentication", async () => {
    await request(app).post("/api/complaints").send({}).expect(401);
  });

  it("rejects missing subject", async () => {
    await request(app)
      .post("/api/complaints")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ feedbackId, description: "Some description here." })
      .expect(422);
  });

  it("rejects missing description", async () => {
    await request(app)
      .post("/api/complaints")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ feedbackId, subject: "Subject" })
      .expect(422);
  });

  it("creates a complaint linked to feedback automatically (no manual feedbackId entered by user)", async () => {
    // The feedbackId comes from the feedback detail page, not typed by the user
    const res = await request(app)
      .post("/api/complaints")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        feedbackId,            // resolved by app from context, not user-typed
        subject: "Issue with transaction",
        description: "The other party did not follow through as agreed."
      })
      .expect(201);

    complaintId = res.body.id;
    expect(res.body.status).toBe("PENDING");
    expect(res.body.feedbackId).toBe(feedbackId);
    expect(res.body.feedback).toBeDefined();
    expect(res.body.feedback.id).toBe(feedbackId);
  });

  it("prevents duplicate complaint for same feedback", async () => {
    await request(app)
      .post("/api/complaints")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ feedbackId, subject: "Again", description: "Duplicate complaint attempt here." })
      .expect(409);
  });

  it("prevents non-feedback-owner from creating complaint", async () => {
    const { token: s2Token } = await loginAs("student2@gmail.com", "student@2");
    await request(app)
      .post("/api/complaints")
      .set("Authorization", `Bearer ${s2Token}`)
      .send({ feedbackId, subject: "Unauthorized", description: "This should not be allowed at all." })
      .expect(403);
  });

  it("rejects complaint for non-existent feedback", async () => {
    await request(app)
      .post("/api/complaints")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ feedbackId: "nonexistent-id", subject: "Test", description: "Test description text here." })
      .expect(404);
  });
});

describe("GET /api/complaints/my — my complaints", () => {
  it("requires authentication", async () => {
    await request(app).get("/api/complaints/my").expect(401);
  });

  it("returns student complaints", async () => {
    const res = await request(app)
      .get("/api/complaints/my")
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0].userId).toBe(studentId);
  });
});

describe("GET /api/complaints/:id — complaint detail", () => {
  it("returns complaint for owner", async () => {
    const res = await request(app)
      .get(`/api/complaints/${complaintId}`)
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(200);
    expect(res.body.id).toBe(complaintId);
    expect(res.body.feedback).toBeDefined();
  });

  it("denies non-owner non-admin access", async () => {
    const { token: s2Token } = await loginAs("student2@gmail.com", "student@2");

    await request(app)
      .get(`/api/complaints/${complaintId}`)
      .set("Authorization", `Bearer ${s2Token}`)
      .expect(403);
  });

  it("allows admin to view any complaint", async () => {
    const res = await request(app)
      .get(`/api/complaints/${complaintId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);
    expect(res.body.id).toBe(complaintId);
  });
});

describe("GET /api/complaints — admin list complaints", () => {
  it("requires admin role", async () => {
    await request(app)
      .get("/api/complaints")
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(403);
  });

  it("lists all complaints for admin", async () => {
    const res = await request(app)
      .get("/api/complaints")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("filters by status", async () => {
    const res = await request(app)
      .get("/api/complaints?status=PENDING")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);
    res.body.forEach((c: { status: string }) => {
      expect(c.status).toBe("PENDING");
    });
  });
});

describe("PATCH /api/complaints/:id/seen — admin mark seen", () => {
  it("requires admin role", async () => {
    await request(app)
      .patch(`/api/complaints/${complaintId}/seen`)
      .set("Authorization", `Bearer ${studentToken}`)
      .expect(403);
  });

  it("marks complaint as SEEN", async () => {
    const res = await request(app)
      .patch(`/api/complaints/${complaintId}/seen`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);
    expect(res.body.status).toBe("SEEN");
  });
});

describe("PATCH /api/complaints/:id/reply — admin reply", () => {
  it("requires admin role", async () => {
    await request(app)
      .patch(`/api/complaints/${complaintId}/reply`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ reply: "Test reply" })
      .expect(403);
  });

  it("rejects empty reply", async () => {
    await request(app)
      .patch(`/api/complaints/${complaintId}/reply`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ reply: "" })
      .expect(422);
  });

  it("admin replies and status becomes ANSWERED", async () => {
    const res = await request(app)
      .patch(`/api/complaints/${complaintId}/reply`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ reply: "We have reviewed your complaint and taken action." })
      .expect(200);
    expect(res.body.status).toBe("ANSWERED");
    expect(res.body.adminReply).toBe("We have reviewed your complaint and taken action.");
  });
});
