import { registerDestructor } from "@ember/destroyable";
import { LinkTo } from "@ember/routing";
import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import { createThemeSpace } from "@themespace/web";

const { store } = createThemeSpace();

export default class extends Component {
  @tracked appearance = store.appearance();

  constructor() {
    super(...arguments);
    registerDestructor(
      this,
      store.subscribe(() => (this.appearance = store.appearance())),
    );
  }

  <template>
    <LinkTo @route="index">Settings</LinkTo>
    <LinkTo @route="notes">Notes</LinkTo>
    <output data-appearance>{{this.appearance}}</output>
    {{outlet}}
  </template>
}
