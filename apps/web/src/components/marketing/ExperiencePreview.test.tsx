import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi } from "vitest";
import { ExperiencePreview } from "./ExperiencePreview";

const locale = vi.hoisted(()=>({value:"en"}));
vi.mock("@/i18n/I18nContext",()=>({useI18n:()=>({locale:locale.value})}));
const mount=()=>render(<MemoryRouter><ExperiencePreview/></MemoryRouter>);
describe("read-only product experience preview",()=>{
  it("walks all six participant states without issuing any real credential",()=>{
    locale.value="en"; mount();
    expect(screen.getByText(/Example only/)).toBeInTheDocument();
    expect(screen.getByRole("button",{name:"Previous step"})).toBeDisabled();
    for(const [i,label] of ["Invite","Access","Attend","Connect","Keep"].entries()){
      fireEvent.click(screen.getByRole("button",{name:"Next step"}));
      expect(screen.getByText("Step "+(i+2)+" of 6")).toBeInTheDocument();
      expect(screen.getByRole("button",{name:new RegExp(label)})).toHaveAttribute("aria-current","step");
    }
    expect(screen.getByRole("button",{name:"Next step"})).toBeDisabled();
    expect(screen.getByText(/no item issued/)).toBeInTheDocument();
    expect(screen.getByRole("link",{name:"Explore real Moments"})).toHaveAttribute("href","/live");
    expect(document.querySelector("form,input,canvas")).toBeNull();
  });
  it("switches independently to each stakeholder and actual exploration route",()=>{
    locale.value="en";mount();
    const roles=screen.getByRole("group",{name:"Choose your experience"});
    for(const [role,href,total] of [["Host","/hosting",4],["Create","/for-creators",3],["Merchant","/for-merchants",3],["Brand","/for-brands",3]] as const){
      fireEvent.click(within(roles).getByRole("button",{name:role}));
      expect(within(roles).getByRole("button",{name:role})).toHaveAttribute("aria-pressed","true");
      expect(screen.getByText("Step 1 of "+total)).toBeInTheDocument();
      expect(screen.getByRole("link")).toHaveAttribute("href",href);
      fireEvent.click(screen.getByRole("button",{name:"Next step"}));
      expect(screen.getByText("Step 2 of "+total)).toBeInTheDocument();
    }
  });
  it("provides explicit keyboard/focusable controls, direct step selection and bounded swipe",()=>{
    locale.value="en";mount();
    fireEvent.click(screen.getByRole("button",{name:/3 Access/}));
    expect(screen.getByText("Step 3 of 6")).toBeInTheDocument();
    const visual=document.querySelector(".experience-preview-visual")!;
    fireEvent.touchStart(visual,{touches:[{clientX:220,clientY:100}]});
    fireEvent.touchEnd(visual,{changedTouches:[{clientX:100,clientY:103}]});
    expect(screen.getByText("Step 4 of 6")).toBeInTheDocument();
    fireEvent.touchStart(visual,{touches:[{clientX:220,clientY:100}]});
    fireEvent.touchEnd(visual,{changedTouches:[{clientX:205,clientY:260}]});
    expect(screen.getByText("Step 4 of 6")).toBeInTheDocument();
  });
  it.each([["es-419","Solo un ejemplo","Siguiente paso","Paso 2 de 6"],["pt-BR","Apenas exemplo","Próxima etapa","Etapa 2 de 6"]])("localizes %s without English fallback",(lang,sample,next,progress)=>{
    locale.value=lang;mount();
    expect(screen.getByText(new RegExp(sample))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:next}));
    expect(screen.getByText(progress)).toBeInTheDocument();
  });
});
