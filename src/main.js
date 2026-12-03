import "./assets/base.css";
import "./assets/satoshi.css";

import {createApp} from "vue";
import {createPinia} from "pinia";
import App from "./App.vue";
import Icon from "./components/ui/Icon.vue";
import {clickOutside} from "./utils/clickOutside";

const app = createApp(App);
const pinia = createPinia();
app.component('Icon', Icon);

app.directive("click-outside", clickOutside);
app.use(pinia);
app.mount("#app");
