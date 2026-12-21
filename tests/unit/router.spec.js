jest.mock("vue-router", () => {
  const MockRouter = jest.fn(function (options) {
    this.options = options;
  });
  MockRouter.install = jest.fn();
  return {
    __esModule: true,
    default: MockRouter
  };
});

import router from "@/router";
import Home from "@/views/Home.vue";

describe("Vue router", () => {
  it("registers home and lazy-loaded about routes", async () => {
    const routes = router.options.routes;
    expect(routes).toHaveLength(2);

    const homeRoute = routes.find(r => r.name === "home");
    expect(homeRoute.path).toBe("/");
    expect(homeRoute.component).toBe(Home);

    const aboutRoute = routes.find(r => r.name === "about");
    expect(aboutRoute.path).toBe("/about");
    expect(typeof aboutRoute.component).toBe("function");

    const aboutModule = await aboutRoute.component();
    expect(aboutModule.default.name).toBe("about");
  });
});
