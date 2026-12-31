import EmberApp from "ember-strict-application-resolver";
import "@themespace/web/element";
import "@themespace/web/styles.css";

class App extends EmberApp {
  modules = import.meta.glob("./{router,templates/*}.{js,gjs}", { eager: true });
}

App.create();
