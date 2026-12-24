import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi, expect, it, afterEach } from "vitest";
import PromoCardStudio from "./PromoCardStudio";
const state = vi.hoisted(() => ({
  roles: ["merchant"],
  locale: "en",
  create: vi.fn(),
  update: vi.fn(),
}));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "u" }, roles: state.roles, organizations: [] }),
}));
vi.mock("@/contexts/MarketContext", () => ({
  useMarket: () => ({
    city: { id: "kingston", name: "Kingston", countryCode: "JM" },
  }),
}));
vi.mock("@/i18n/I18nContext", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/i18n/I18nContext")>();
  return { ...actual, useLocalizedText: () => (key: string, vars?: Record<string, string | number>) => actual.translate(key, vars, actual.normalizeLocale(state.locale)),
  useI18n: () => ({ locale: state.locale }) };
});
vi.mock("@/components/offers/ReturnCard", () => ({ ReturnCard: () => null }));
vi.mock("@/hooks/useOffers", () => ({
  useOwnerOffers: () => ({ data: [] }),
  useCreateOffer: () => ({ mutateAsync: state.create }),
  useUpdateOffer: () => ({ mutateAsync: state.update }),
}));
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.clearAllMocks();
});
it.each([
  ["en", "Save draft", "Activate offer", "Pause claims"],
  ["es-419", "Guardar borrador", "Activar oferta", "Pausar solicitudes"],
  ["pt-BR", "Salvar rascunho", "Ativar oferta", "Pausar solicitações"],
])(
  "requires approval and preserves wire statuses %s",
  async (locale, save, activate, pause) => {
    state.roles = ["merchant"];
    state.locale = locale;
    sessionStorage.setItem(
      "promorang.pitch",
      JSON.stringify({
        merchant: "Test shop",
        title: "Coffee",
        terms: "With breakfast",
        finish: "Indigo",
      }),
    );
    let draft: any;
    state.create.mockImplementation(
      async (data) =>
        (draft = {
          ...data,
          id: "sample",
          quantity_redeemed: 0,
          quantity_reserved: 0,
        }),
    );
    state.update.mockImplementation(async (data) => ({ ...draft, ...data }));
    render(
      <MemoryRouter>
        <PromoCardStudio />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText(save));
    const button = await screen.findByText(activate);
    expect(button).toBeDisabled();
    expect(state.update).not.toHaveBeenCalled();
    expect(draft).toMatchObject({
      status: "draft",
      fulfillment_type: "merchant_validation",
      per_user_limit: 1,
      metadata: {
        promocard_design: { merchant: "Test shop", finish: "Indigo" },
      },
      distributions: [{ channel: "direct", trigger_event: "claim" }],
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(button);
    fireEvent.click(await screen.findByText(pause));
    await screen.findByRole("checkbox");
    expect(state.update.mock.calls.map(([d]) => d.status)).toEqual([
      "active",
      "paused",
    ]);
  },
);
it("blocks participants", () => {
  state.roles = ["participant"];
  state.locale = "en";
  render(
    <MemoryRouter>
      <PromoCardStudio />
    </MemoryRouter>,
  );
  expect(screen.queryByText("Save draft")).toBeNull();
});
