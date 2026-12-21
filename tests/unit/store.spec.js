import axios from "axios";
import store from "@/store";

jest.mock("axios", () => ({
  get: jest.fn()
}));

describe("Vuex store", () => {
  beforeEach(() => {
    store.commit("updateLoadMessage", "");
    jest.clearAllMocks();
  });

  it("initializes with empty startMessage and updates via mutation", () => {
    expect(store.state.startMessage).toBe("");
    store.commit("updateLoadMessage", "Ready to play");
    expect(store.state.startMessage).toBe("Ready to play");
  });

  it("commits startMessage when doPageLoad succeeds", async () => {
    axios.get.mockResolvedValue({ data: "Hello from sudoku-service" });

    await store.dispatch("doPageLoad");

    expect(axios.get).toHaveBeenCalledWith("http://sudoku-service:8080");
    expect(store.state.startMessage).toBe("Hello from sudoku-service");
  });

  it("rejects when doPageLoad request fails", async () => {
    const error = new Error("Network Error");
    axios.get.mockRejectedValue(error);

    await expect(store.dispatch("doPageLoad")).rejects.toThrow("Network Error");
    expect(store.state.startMessage).toBe("");
  });
});
