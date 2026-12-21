import Vuex from "vuex";
import { BootstrapVue } from "bootstrap-vue";
import { mount, shallowMount, createLocalVue } from "@vue/test-utils";
import App from "@/App.vue";
import Nav from "@/components/Nav.vue";
import ChoosePuzzle from "@/components/ChoosePuzzle.vue";
import Home from "@/views/Home.vue";
import About from "@/views/About.vue";

const localVue = createLocalVue();
localVue.use(Vuex);
localVue.use(BootstrapVue);

const flushPromises = () => new Promise(resolve => setTimeout(resolve, 0));

describe("sudoku-ui components and views", () => {
  it("Nav renders Home and About links", () => {
    const wrapper = mount(Nav, {
      localVue,
      stubs: {
        "router-link": {
          props: ["to"],
          template: "<a :href=\"to\"><slot /></a>"
        }
      }
    });
    const links = wrapper.findAll("a");
    expect(links).toHaveLength(2);
    expect(links.at(0).text()).toBe("Home");
    expect(links.at(0).attributes("href")).toBe("/");
    expect(links.at(1).text()).toBe("About");
    expect(links.at(1).attributes("href")).toBe("about");
  });

  it("ChoosePuzzle loads and displays startMessage from Vuex store", async () => {
    const store = new Vuex.Store({
      state: { startMessage: "" },
      mutations: {
        updateLoadMessage(state, payload) {
          state.startMessage = payload;
        }
      },
      actions: {
        doPageLoad({ commit }) {
          commit("updateLoadMessage", "Service online");
          return Promise.resolve();
        }
      }
    });

    const wrapper = mount(ChoosePuzzle, { localVue, store });
    await flushPromises();

    expect(wrapper.text()).toContain("Choose a puzzle");
    expect(wrapper.text()).toContain("Service online");
  });

  it("ChoosePuzzle logs error when doPageLoad fails", async () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    const store = new Vuex.Store({
      state: { startMessage: "" },
      actions: {
        doPageLoad() {
          return Promise.reject(new Error("Service unavailable"));
        }
      }
    });

    const wrapper = mount(ChoosePuzzle, { localVue, store });
    await flushPromises();

    expect(errorSpy).toHaveBeenCalled();
    expect(wrapper.vm.message).toBe("");
    errorSpy.mockRestore();
  });

  it("Home, About, and App render expected child views", () => {
    const homeWrapper = shallowMount(Home, { localVue });
    expect(homeWrapper.findComponent(Nav).exists()).toBe(true);
    expect(homeWrapper.findComponent(ChoosePuzzle).exists()).toBe(true);

    const aboutWrapper = shallowMount(About, { localVue });
    expect(aboutWrapper.findComponent(Nav).exists()).toBe(true);
    expect(aboutWrapper.text()).toContain("This is an about page");

    const appWrapper = mount(App, {
      localVue,
      stubs: {
        "router-view": {
          template: "<div>HomeStub</div>"
        }
      }
    });
    expect(appWrapper.find("#app").exists()).toBe(true);
    expect(appWrapper.text()).toContain("HomeStub");
  });
});
