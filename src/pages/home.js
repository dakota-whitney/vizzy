import PageLink from "../components/page-link";

// Define the home link component
export default class HomeLink extends PageLink {

  // Give the link a title and bootstrap icon in the top navbar
  constructor() {
    super({ title: "Home", icon: "house" });
  }

  // Make this the first page that renders on initial navigation
  async connectedCallback() {
    await super.connectedCallback();
    this.dataset.active = true;
    this.render();
  }
};
