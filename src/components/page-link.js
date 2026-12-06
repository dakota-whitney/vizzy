import { functions } from "../config"
import { httpsCallable } from "firebase/functions";
import * as bootstrap from 'bootstrap';

// Define page link custom component
// These are the links on the top navbar
export default class PageLink extends HTMLElement {

  // Initialize static properties
  // get_template fetches a page's HTML from FB functions
  static getTemplate = httpsCallable(functions, "get_template");

  // Initialize references to root DOM nodes
  static wrapper = document.body.querySelector(".app-wrapper");
  static header = this.wrapper.querySelector("#page-header");
  static content = this.wrapper.querySelector("#page-content");
  static spinner = document.getElementById("page-spinner");
  static alert = document.getElementById("alert");

  // Initialize static object of link references
  // Each property will be a reference to a page/table link
  // Keys will be each element's ID
  static links = {};

  // Toggles the global active link/page to the whichever link was clicked
  // Derenders and deactivates the current link/page
  // Renders and activates the next link/page
  static togglePage(next) {
    const currentLink = this.links[history.state.page];
    const nextLink = this.links[next];
    if(currentLink) {
      delete currentLink.dataset.active;
      currentLink.derender();
    };
    nextLink.dataset.active = true;
    nextLink.render();
  }

  // Toggle active link/page when the back/forward buttons are clicked
  static onNavigate(popStateEvent) {
    if (!popStateEvent.state) return;
    const next = popStateEvent.state.page;
    if(next in this.links) return this.togglePage(next);
    this.togglePage("home");
    history.replaceState({ page: "home" }, "", "/home")
  }

  // Show a bootstrap alert above the page header
  // Close it after 5 seconds
  static showAlert(alertText) {
    const alertNode = this.alert.content.cloneNode(true);
    alertNode.querySelector("span").textContent = alertText;
    this.header.before(alertNode);
    const alert = bootstrap.Alert.getOrCreateInstance(".alert-danger");
    setTimeout(() => alert.close(), 5000)
  }

  // Show a bootstrap spinner on various loading operations
  // Wait for two animation frames to pass before starting the operation
  static loading(show = true) {
    return new Promise(res => {
      if(show) {
        this.wrapper.classList.add("opacity-50");
        this.spinner.classList.remove("d-none");
      } else {
        this.wrapper.classList.remove("opacity-50");
        this.spinner.classList.add("d-none");
      }
      requestAnimationFrame(() => requestAnimationFrame(res));
    })
  }

  // Initialize the custom element
  // Reference the header and page nodes again and capture the title and icon if provided
  constructor({ title = "", icon = "" } = {}) {
    super();
    this.header = PageLink.header;
    this.page = PageLink.content;
    if(title) this.title = title;
    if(icon) this.icon = icon;
  }

  // Fetch the page's template by the link's HTML id
  // Initialize an abort controller and add the instance to the global link references
  async connectedCallback() {
    const template = { template: this.id };
    const response = await PageLink.getTemplate(template);
    this.template = response.data;
    PageLink.links[this.id] = this;
    this.renderLink();
  }

  // Build and render the link in the top navbar
  // Add navigation handlers
  renderLink() {
    const linkTitle = document.createElement("span");
    linkTitle.textContent = this.title;

    const a = document.createElement("a");
    a.classList.add("nav-link");

    const icon = document.createElement("i");
    icon.classList.add("nav-icon", "bi", `bi-${this.icon}`, "me-1");

    a.append(icon);
    a.append(linkTitle);

    const link = document.createElement("li");
    link.classList.add("nav-item");
    link.style.cursor = "pointer";

    link.append(a);
    this.append(link);

    this.addEventListener("click", () => this.navigate())
  }

  // Handler for navigating between pages
  navigate(next = this.id) {
    PageLink.togglePage(next);
    const slug = encodeURIComponent(next);
    history.pushState({ page: next }, "", `/${slug}`);
  }

  // Replace the header and page with the instance's header and page
  async render() {
    await PageLink.loading();
    this.controller = new AbortController();
    this.header.textContent = this.title;
    this.page.innerHTML = this.template;
    return PageLink.loading(false)
  }

  // On derender, abort any anonymous handlers
  derender() {
    this.controller.abort();
  }
}

// Initialize the popstate handler and initial history
window.addEventListener("popstate", e => PageLink.onNavigate(e));
history.replaceState({ page: "home" }, "", "/home");
