import PageLink from "../components/page-link";
import TableLink from "../components/table-link"
import { functions } from "../config";
import { httpsCallable } from "firebase/functions";
import DOMPurify from 'dompurify';

// Initialize file parsing functions using Firebase functions
// File data is passed to Python functions which uses pandas to parse
const csvToJSON = httpsCallable(functions, "csv_to_json");
const excelToJSON = httpsCallable(functions, "excel_to_json");

// Define a JSON reviver for parsing the data that is received from Firebase
// Sanitize any string values using DOMPurify
const reviver = (_, value) => typeof value === "string" ? DOMPurify.sanitize(value) : value;

// Define upload link component
export default class UploadLink extends PageLink {

  // Pass a title and bootstrap icon
  constructor() {
    super({ title: "Upload", icon: "upload" });
  }

  // Add an upload handler to the file input
  async render() {
    await super.render();
    const fileInput = this.page.querySelector("input");

    fileInput.addEventListener(
      "change",
      event => this.uploadFile(event),
      { signal: this.controller.signal }
    )
  }

  // Parse a .csv as an array of row objects
  // Each key in the row is the column paired with the cell value
  async parseCSV(file) {
    const fileText = await file.text();
    const { data } = await csvToJSON({ text: fileText });
    return JSON.parse(data, reviver);
  }

  // Parse a .xlsx as an array of row objects
  // Each key in the row is the column paired with the cell value
  async parseExcel(file) {
    const fileBuffer = await file.arrayBuffer();
    const uint8 = new Uint8Array(fileBuffer);
    const base64 = uint8.toBase64();
    const { data } = await excelToJSON({ text: base64 });
    return JSON.parse(data, reviver);
  }

  // Get file name and extension to identify the parsing function to use
  // Pass the parsed data to the TableLink component's insert method
  async uploadFile(changeEvent) {
    await PageLink.loading();

    const [file] = changeEvent.target.files;
    const fileName = file.name.split(".");
    const extension = fileName.pop();

    console.log(`Uploading ${fileName}`)

    const data = extension.match(/(xlsx|xls)$/) ? 
      await this.parseExcel(file) : 
      await this.parseCSV(file);
    

    TableLink.insertUpload(fileName[0], data);
  }
};
