// TestBed in this project only: core's, vanilla's and react's tests load no Angular.
import { getTestBed, TestBed } from "@angular/core/testing";
import { BrowserTestingModule, platformBrowserTesting } from "@angular/platform-browser/testing";
import { afterEach } from "vitest";

getTestBed().initTestEnvironment(BrowserTestingModule, platformBrowserTesting(), {
  teardown: { destroyAfterEach: true },
});
// TestBed resets itself through a global `afterEach` (Jasmine's, Jest's); Vitest's needs `globals`.
afterEach(() => TestBed.resetTestingModule());
