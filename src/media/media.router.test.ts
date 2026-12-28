import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by type", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    await agent.post("/media").send({ title: "Hades", type: "game" });
    await agent.post("/media").send({ title: "Inception", type: "movie" });

    const res = await agent.get("/media?type=book");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune", type: "book" }],
      totalItems: 1,
      totalPages: 1,
    });
  });

  it("returns empty list when no items match the type filter", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media?type=game");

    expect(res.body).toMatchObject({
      items: [],
      totalItems: 0,
      totalPages: 0,
    });
  });

  it("combines type and status filters with AND logic", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });
    await agent
      .post("/media")
      .send({ title: "LOTR", type: "book", status: "planned" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "completed", rating: 4 });

    const res = await agent.get("/media?type=book&status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune", type: "book", status: "completed" }],
      totalItems: 1,
    });
  });

  it("combines type filter with sorting and pagination", async () => {
    await agent
      .post("/media")
      .send({ title: "R1", type: "book", status: "completed", rating: 1 });
    await agent
      .post("/media")
      .send({ title: "R5", type: "book", status: "completed", rating: 5 });
    await agent
      .post("/media")
      .send({ title: "R3", type: "book", status: "completed", rating: 3 });
    await agent
      .post("/media")
      .send({ title: "Other", type: "movie", status: "completed", rating: 4 });

    const res = await agent.get(
      "/media?type=book&sortBy=rating&page=1&perPage=2",
    );

    expect(res.body).toMatchObject({
      items: [
        { title: "R5", rating: 5 },
        { title: "R3", rating: 3 },
      ],
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid type value", async () => {
    const res = await agent.get("/media?type=podcast");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });

  it("sorts by rating descending by default", async () => {
    await agent
      .post("/media")
      .send({ title: "Low", type: "book", status: "completed", rating: 2 });
    await agent
      .post("/media")
      .send({ title: "High", type: "book", status: "completed", rating: 5 });
    await agent
      .post("/media")
      .send({ title: "Mid", type: "book", status: "completed", rating: 3 });

    const res = await agent.get("/media?sortBy=rating");

    const titles = (res.body as { items: { title: string }[] }).items.map(
      (i) => i.title,
    );
    expect(titles).toEqual(["High", "Mid", "Low"]);
  });

  it("sorts by rating ascending when order=asc", async () => {
    await agent
      .post("/media")
      .send({ title: "Low", type: "book", status: "completed", rating: 2 });
    await agent
      .post("/media")
      .send({ title: "High", type: "book", status: "completed", rating: 5 });

    const res = await agent.get("/media?sortBy=rating&order=asc");

    const titles = (res.body as { items: { title: string }[] }).items.map(
      (i) => i.title,
    );
    expect(titles).toEqual(["Low", "High"]);
  });

  it("puts null ratings last in descending order", async () => {
    await agent.post("/media").send({ title: "Unrated", type: "book" });
    await agent
      .post("/media")
      .send({ title: "Rated", type: "book", status: "completed", rating: 3 });

    const res = await agent.get("/media?sortBy=rating");

    const titles = (res.body as { items: { title: string }[] }).items.map(
      (i) => i.title,
    );
    expect(titles).toEqual(["Rated", "Unrated"]);
  });

  it("puts null ratings last in ascending order", async () => {
    await agent.post("/media").send({ title: "Unrated", type: "book" });
    await agent
      .post("/media")
      .send({ title: "Rated", type: "book", status: "completed", rating: 1 });

    const res = await agent.get("/media?sortBy=rating&order=asc");

    const titles = (res.body as { items: { title: string }[] }).items.map(
      (i) => i.title,
    );
    expect(titles).toEqual(["Rated", "Unrated"]);
  });

  it("sorts same-rating items by createdAt descending", async () => {
    await agent
      .post("/media")
      .send({ title: "Older", type: "book", status: "completed", rating: 4 });
    await agent
      .post("/media")
      .send({ title: "Newer", type: "book", status: "completed", rating: 4 });

    const res = await agent.get("/media?sortBy=rating");

    const titles = (res.body as { items: { title: string }[] }).items.map(
      (i) => i.title,
    );
    expect(titles).toEqual(["Newer", "Older"]);
  });

  it("ignores order when sortBy is not provided", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });

    const res = await agent.get("/media?order=asc");

    expect(res.status).toBe(200);
    const titles = (res.body as { items: { title: string }[] }).items.map(
      (i) => i.title,
    );
    expect(titles).toEqual(["Second", "First"]);
  });

  it("sorts by rating with status filter and pagination", async () => {
    await agent
      .post("/media")
      .send({ title: "R1", type: "book", status: "completed", rating: 1 });
    await agent
      .post("/media")
      .send({ title: "R5", type: "movie", status: "completed", rating: 5 });
    await agent
      .post("/media")
      .send({ title: "R3", type: "game", status: "completed", rating: 3 });
    await agent
      .post("/media")
      .send({ title: "Planned", type: "book", status: "planned" });

    const res = await agent.get(
      "/media?sortBy=rating&status=completed&page=1&perPage=2",
    );

    expect(res.body).toMatchObject({
      items: [
        { title: "R5", rating: 5 },
        { title: "R3", rating: 3 },
      ],
      page: 1,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("falls back to createdAt desc when all ratings are null", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "movie" });
    await agent.post("/media").send({ title: "Third", type: "game" });

    const res = await agent.get("/media?sortBy=rating");

    const titles = (res.body as { items: { title: string }[] }).items.map(
      (i) => i.title,
    );
    expect(titles).toEqual(["Third", "Second", "First"]);
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
