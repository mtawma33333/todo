import { cleanup, render, screen } from "@solidjs/testing-library";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Integration test at the page seam: the Home route wires header, palette,
// and list together against the API contract. The mock sits at the network
// boundary (the Eden Treaty client), whose response shape { data, error }
// comes from the client's own types.
//
// The tasks state is a module-level singleton, so each test gets a fresh
// module registry (vi.resetModules) to start from an empty list.
const getTasks = vi.fn(async () => ({ data: [], error: null }));

vi.mock("../lib/api", async () => {
  const actual = await vi.importActual<typeof import("../lib/api")>("../lib/api");
  return {
    ...actual,
    api: {
      tasks: {
        get: getTasks,
        post: vi.fn(async () => ({ data: null, error: null })),
      },
    },
  };
});

afterEach(cleanup);
beforeEach(() => {
  vi.resetModules();
  getTasks.mockReset();
  getTasks.mockResolvedValue({ data: [], error: null } as never);
});

describe("Home page", () => {
  test("renders header, palette trigger, and Task rows", async () => {
    getTasks.mockResolvedValue({
      data: [
        {
          id: 1,
          title: "Buy milk",
          body: "2 liters",
          wait: null,
          schedule: null,
          due: "2024-01-15T09:00:00.000Z",
          durationMinute: 90,
          completeAt: null,
          createAt: "2024-01-01T00:00:00.000Z",
          updateAt: "2024-01-01T00:00:00.000Z",
        },
      ],
      error: null,
    } as never);
    const Home = (await import("./index")).default;
    render(() => <Home />);
    expect(await screen.findByText("Todo")).toBeInTheDocument();
    expect(screen.getByText("Search or type a command…")).toBeInTheDocument();
    // Task row: title, body, duration, date
    expect(await screen.findByText("Buy milk")).toBeInTheDocument();
    expect(screen.getByText("2 liters")).toBeInTheDocument();
    expect(screen.getByText("1h 30m")).toBeInTheDocument();
    // date rendered in local time, YYYY-MM-DD HH:mm
    expect(screen.getByText(/2024-01-1[45] \d{2}:\d{2}/)).toBeInTheDocument();
  }, 10000);

  test("empty list shows the hint", async () => {
    const Home = (await import("./index")).default;
    render(() => <Home />);
    expect(await screen.findByText("No tasks yet. Use Ctrl+K to add one.")).toBeInTheDocument();
  }, 10000);
});
