import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests',testMatch:'**/company.browser.mjs',workers:1,timeout:35000,expect:{timeout:5000},
 webServer:{command:'npm start',env:{PORT:'4197',S_TEAM_TEST:'1'},url:'http://127.0.0.1:4197',reuseExistingServer:false},
 use:{baseURL:'http://127.0.0.1:4197',channel:'chrome',headless:true,viewport:{width:1440,height:1000},trace:'retain-on-failure'},reporter:'list'});
