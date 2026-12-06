// Define a wrapper class for the IndexDB API
export default class IndexedDB extends EventTarget {

  // Get an IDB instance from a name
  static get(dbName) {
    return new Promise((res, rej) => {
      console.log(`Requesting DB ${dbName}`);
      const dbRequest = indexedDB.open(dbName);
      dbRequest.onerror = (error) => rej(error);
      dbRequest.onsuccess = () => res(dbRequest.result);
    });
  }

  // Create an object store from a DB name and version
  static createObjectStore({
    dbName,
    dbVersion,
    objectStoreName,
    objectStoreData,
  }) {
    return new Promise((res, rej) => {
      const newVersion = dbVersion + 1;
      console.log(`Requesting DB ${dbName}`);

      const dbRequest = indexedDB.open(dbName, newVersion);
      dbRequest.onerror = (error) => rej(error);

      dbRequest.onupgradeneeded = () => {
        const db = dbRequest.result;
        const key = { autoIncrement: true };
        console.log(`Creating object store ${objectStoreName}`);
        const objectStore = db.createObjectStore(objectStoreName, key);
        objectStoreData.forEach((row) => objectStore.add(row));
      };

      dbRequest.onsuccess = () => res(dbRequest.result);
    });
  }

  // Retrieve object store data from a DB name and object store name
  static getObjectStore({ db, objectStoreName }) {
    return new Promise((res, rej) => {
      const transaction = db.transaction(objectStoreName);
      const objectStore = transaction.objectStore(objectStoreName);
      console.log(`Retrieving object store ${objectStoreName}`);
      const dataRequest = objectStore.getAll();
      dataRequest.onerror = (error) => rej(error);
      dataRequest.onsuccess = () => res(dataRequest.result);
    });
  }

  // Replace object store data from a DB name and object store name/data
  static replaceObjectStore({ db, objectStoreName, objectStoreData }) {
    return new Promise((res, rej) => {
      const transaction = db.transaction(objectStoreName, "readwrite");
      const objectStore = transaction.objectStore(objectStoreName);
      console.log(`Replacing object store ${objectStoreName}`);
      const clearRequest = objectStore.clear();
      clearRequest.onerror = (error) => rej(error);
      clearRequest.onsuccess = () =>
        res(objectStoreData.forEach((row) => objectStore.add(row)));
    });
  }

  // Delete an object store from a DB name and version
  static deleteObjectStore({ dbName, dbVersion, objectStoreName }) {
    return new Promise((res, rej) => {
      console.log(`Requesting DB ${dbName}`);
      const newVersion = dbVersion + 1;

      const dbRequest = indexedDB.open(dbName, newVersion);
      dbRequest.onerror = (error) => rej(error);

      dbRequest.onupgradeneeded = async () => {
        const db = dbRequest.result;
        console.log(`Deleting object store ${objectStoreName}`);
        db.deleteObjectStore(objectStoreName);
      };

      dbRequest.onsuccess = () => res(dbRequest.result);
    });
  }

  // Initialize an instance of the wrapper class
  constructor(dbName) {
    super();
    this.name = dbName;
    this.db = null;
  }

  // Close the database connection when an upgrade event is detected
  // When the upgrade is complete, set the db to the upgraded version and emit an upgraded event
  #upgradeVersion() {
    this.db.close();
    const upgraded = new CustomEvent("upgraded");
    this.setDB().then(() => this.dispatchEvent(upgraded));
  }

  // Initialize the IDB instance
  async setDB() {
    this.db = await IndexedDB.get(this.name);
    this.db.onversionchange = () => this.#upgradeVersion();
  }

  // Return the version of the IDB
  get version() {
    return this.db.version;
  }

  // Return the object store names of hthe IDB as an array
  get objectStores() {
    return [...this.db.objectStoreNames];
  }

  // Create an object store using this instance's IDB
  // Update the IDB reference after the version change
  async create(objectStoreName, objectStoreData) {
    return IndexedDB.createObjectStore({
      dbName: this.name,
      dbVersion: this.version,
      objectStoreName,
      objectStoreData,
    });
  }

  // Get data from an object store using this instance's IDB
  getAll(objectStoreName) {
    return IndexedDB.getObjectStore({
      db: this.db,
      objectStoreName
    })
  }

  // Replace data on an object store using this instance's IDB
  replace(objectStoreName, objectStoreData) {
    return IndexedDB.replaceObjectStore({
      db: this.db,
      objectStoreName,
      objectStoreData
    })
  }

  // Delete an object store using this instance's IDB
  // Update the IDB reference after the version change
  async delete(objectStoreName) {
    return IndexedDB.deleteObjectStore({
      dbName: this.name,
      dbVersion: this.version,
      objectStoreName,
    });
  }
}
