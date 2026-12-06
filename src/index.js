// Import dependencies
import "bootstrap";
import "admin-lte";

// Import custom components
import HomeLink from "./pages/home";
import UploadLink from "./pages/upload";
import TableLink from "./components/table-link";

// Define top nav components
customElements.define("home-link", HomeLink);
customElements.define("upload-link", UploadLink);

// Define and initialize table link components
// Append existing IDB stores to sidebar
customElements.define("table-link", TableLink);
TableLink.init().then((tables) => tables.forEach(table => TableLink.appendNew(table)));
