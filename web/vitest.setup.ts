import { expect } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";

// vitest + jest-dom integration
expect.extend(matchers as any);
