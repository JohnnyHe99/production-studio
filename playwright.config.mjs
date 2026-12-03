import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests',testMatch:'*.spec.mjs',testIgnore:'**/._*',workers:1,timeout:30000,use:{baseURL:'http://127.0.0.1:4173',channel:'chrome',headless:true,viewport:{width:1440,height:1000},trace:'retain-on-failure'},reporter:'list'});
