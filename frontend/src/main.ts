import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { setupNative } from './app/core/native';

bootstrapApplication(App, appConfig)
  .then(() => setupNative())
  .catch((err) => console.error(err));
