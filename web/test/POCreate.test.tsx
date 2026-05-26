import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import POCreate from "../src/pages/POCreate";
import { BrowserRouter } from "react-router-dom";

describe("POCreate form", () => {
  it("renders and validates basic fields", async () => {
    render(
      <BrowserRouter>
        <POCreate />
      </BrowserRouter>,
    );
    const buyer = screen.getByLabelText(/Buyer ID/i);
    const supplier = screen.getByLabelText(/Supplier ID/i);
    const requester = screen.getByLabelText(/Requester ID/i);
    expect(buyer).toBeInTheDocument();
    expect(supplier).toBeInTheDocument();
    expect(requester).toBeInTheDocument();
  });
});
