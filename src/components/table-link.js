import IndexedDB from "./idb.js";
import PageLink from "./page-link.js";
import DataTable from "datatables.net-bs5";
import { XYChart } from "./chart.js";

// Get browser storage usage information
async function getStorageInfo() {
  const storageInfo = await navigator.storage.estimate();
  return {
    usage: storageInfo.usageDetails.indexedDB || 0,
    quota: storageInfo.quota,
  };
};

// Define table link component - subclasses the PageLink component
// 'Table' is used interchangeably with 'Object Store' for clarity from the IndexedDB (IDB) component
// These are the sidebar links representing each object store in the Vizzy IDB
export default class TableLink extends PageLink {
  static sidebar = document.body.querySelector(".sidebar-menu");
  static storageDisplay = document.getElementById("storage");

  // Display storage informationon the top navbar
  static async renderStorage() {
    let { usage, quota } = await getStorageInfo();
    usage = Math.round(usage / 1024 / 1024);
    quota = Math.round(quota / 1024 / 1024);
    const [ storageDisplay ] = this.storageDisplay.children;
    storageDisplay.textContent = `${usage}MB / ${quota}MB`;
  }

  // Fetch HTML template and initialize the Vizzy IDB
  // Render storage and return existing object stores
  static async init() {
    const template = { template: "table" };
    const response = await PageLink.getTemplate(template);
    this.template = await response.data;
    this.db = new IndexedDB("Vizzy");
    await this.db.setDB();
    await this.renderStorage();
    return this.db.objectStores;
  }

  // Create and append a table link element to the sidebar
  // The 'new' property indicates a new upload, which will render once connected
  static async appendNew(tableName, tableData = null) {
    await PageLink.links[tableName]?.delete(false)
    const link = document.createElement("table-link");
    link.dataset.table = tableName;
    if (tableData) {
      link.data = tableData;
      link.new = true;
    };
    return this.sidebar.appendChild(link);
  }

  // Create a new object store when a file has been uploaded and parsed
  // If the object store already exists, it will replace the data without deleting it
  static async insertUpload(fileName, fileData) {
    try {
      console.log(`Inserting ${fileName}`)
      const exists = this.db.objectStores.includes(fileName);
      if(exists) await this.db.replace(fileName, fileData)
      else await this.db.create(fileName, fileData);
      this.appendNew(fileName, fileData);
      await this.renderStorage();
    } catch(error) {
      PageLink.showAlert(error.message);
    }
  }

  // Inherit properties/methods from the PageLink component
  constructor() {
    super();
  }

  // Retrieve the table link's associated object store data from the IDB
  // Initialize an abort controller, add to the global list of link references, and render
  async connectedCallback() {
    if (!this.data) this.data = await TableLink.db.getAll(this.dataset.table);
    this.columns = Object.keys(this.data[0]);
    this.controllers = { link: new AbortController() };
    PageLink.links[this.dataset.table] = this;
    return this.renderLink();
  }

  // Build and render the link in the sidebar
  // Add delete and navigate event handlers
  renderLink() {
    const linkText = document.createElement("p");
    linkText.textContent = this.dataset.table;
    linkText.style.cursor = "pointer";

    const { signal } = this.controllers.link;

    linkText.addEventListener(
      "click",
      () => this.navigate(this.dataset.table),
      { signal }
    );

    const a = document.createElement("a");
    a.classList.add("nav-link");

    const icon = document.createElement("i");
    icon.classList.add("nav-icon", "bi", "bi-trash");
    icon.style.cursor = "pointer";

    icon.addEventListener(
      "click",
      () => this.delete(),
      { signal }
    )

    a.append(icon);
    a.append(linkText);

    const link = document.createElement("li");
    link.classList.add("nav-item");
    link.append(a);

    this.append(link);
    if(this.new) this.navigate(this.dataset.table);

    PageLink.loading(false);
  }

  // Render the table in the main content area
  // Initialize event handlers for the chart inputs
  async render() {
    await PageLink.loading();
    this.controllers.page = new AbortController();

    this.header.textContent = this.dataset.table;
    this.page.innerHTML = TableLink.template;

    this.dt = new DataTable("table", this.options);
    this.types = this.dt.columns().types().toArray();

    this.chartType = this.page.querySelector("#chart-type");
    this.axisInputs = this.page.querySelectorAll(".axis-input");
    this.chartRoot = this.page.querySelector("#chart");
    
    this.initChartControls();

    const viewSelect = this.page.querySelector("#view-select");
    const table = this.page.querySelector(".table-responsive");
    const chartInputs = this.page.querySelectorAll(".chart-inputs")

    viewSelect.addEventListener(
      "change",
      (event) => this.toggleControls(event, table, chartInputs),
      { signal: this.controllers.page.signal }
    )

    return PageLink.loading(false);
  }

  // Identify the first ID and numeric column in the table as the X and Y defaults
  // Add handlers to create a chart whenever an input is changed
  initChartControls() {
    const { signal } = this.controllers.page;
    this.chartType.addEventListener("change", () => this.renderChart(), { signal });

    const options = this.columns.map(column => `<option>${column}</option>`).join("");
    const idCol = this.columns.findIndex(col => col.match(/id/i));
    const defaultX = idCol ?? 0;
    const firstNumCol = this.types.findIndex((type, i) => type === "num" && i !== defaultX);
    const defaultY = firstNumCol ?? this.columns.find((_, i) => i !== defaultX);

    this.axisInputs.forEach((control, i) => {
      control.innerHTML = options;
      control.addEventListener("change", () => this.renderChart(), { signal });
      control.selectedIndex = i ? defaultY : defaultX;
    })
  }

  // Handler for toggling between the datatable view and chart view
  toggleControls(changEvent, table, chartInputs) {
    const viewSelect = changEvent.target.value;

    if (viewSelect === "Table") {
      table.hidden = false;
      return chartInputs.forEach(select => select.hidden = true);
    }

    table.hidden = true;
    chartInputs.forEach(select => select.hidden = false);
    this.chartRoot.hidden = false;

    this.renderChart();
  }

  // Handler for rendering a chart based on the chart inputs
  async renderChart() {
    await PageLink.loading();
    this.chart?.destroy();

    const xLabel = this.axisInputs[0].value;
    const x = this.dt.column(`${xLabel}:name`).data().toArray();

    const yLabel = this.axisInputs[1].value;
    const yCol = this.dt.column(`${yLabel}:name`);
    const y = yCol.data().toArray();

    const root = this.chartRoot;
    const type = this.chartType.value.toLowerCase();

    if (yLabel.match(/id/i)) PageLink.showAlert("Cannot chart an ID column on the Y-axis");
    else if (yCol.type() !== "num") PageLink.showAlert("Cannot chart non-numeric data on the Y-axis")
    else if(type.match(/bar|line/)) this.chart = new XYChart({ root, x, y, type, label: yLabel });

    return PageLink.loading(false);
  }

  // Get options for the DataTables table view
  get options() {
    return {
      columns: this.columns.map((column) => {
        return {
          data: column,
          title: column,
          name: column,
          defaultContent: "",
        };
      }),
      data: this.data,
      scroller: true,
      scrollY: "50vh",
      ordering: {
        indicators: false,
        handler: false,
      },
      columnControl: ["order", ["search", "searchList"]],
    };
  }

  // Derender the page when another link is navigated to
  // Delete DOM references in case the link is removed
  derender() {
    this.controllers?.page?.abort();
    delete this.dt;
    delete this.chartType;
    delete this.axisInputs;
    delete this.chartRoot;
  }

  // When the delete icon is clicked, delete the object store
  // Also abort any handlers and move history back if we're on its page
  // Set deleteTable to false in case a table is replaced instead of deleted
  async delete(deleteTable = true) {
    try {
      await PageLink.loading();
      if(deleteTable) await TableLink.db.delete(this.dataset.table);
      this.derender();
      this.controllers?.link?.abort();
      await PageLink.loading(false);
      if(history.state.page === this.dataset.table) history.back();
      this.remove();
    } catch(e) {
      PageLink.showAlert(e.message)
    }
  }

  // Remove this link from the global object
  disconnectedCallback() {
    delete PageLink.links[this.dataset.table];
  }
}
