import {afterEach,describe,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,screen,within} from "@testing-library/react";
import {withI18n} from "@/test/withI18n";
import {stakeholderStoryboardCopy,type StoryRole} from "@/i18n/stakeholder-storyboard-copy";
import type {Locale} from "@/i18n/translations";
import {StakeholderStoryboard} from "./StakeholderStoryboard";
const roles=Object.keys(stakeholderStoryboardCopy.en.stories) as StoryRole[];
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
describe("Concrete read-only stakeholder examples",()=>{
  it.each(["en","es-419","pt-BR"] as Locale[])("localizes every role and its complete fictional journey: %s",locale=>{
    for(const role of roles){
      const copy=stakeholderStoryboardCopy[locale];const story=copy.stories[role];
      const fakeFetch=vi.fn();vi.stubGlobal("fetch",fakeFetch);
      const v=render(withI18n(<StakeholderStoryboard role={role}/>,locale));
      expect(screen.getByText(copy.example)).toBeVisible();
      expect(within(v.container.querySelector("header") as HTMLElement).getByRole("heading",{name:story.title})).toBeVisible();
      expect(screen.getAllByRole("tab")).toHaveLength(3);
      expect(screen.getAllByRole("tab").filter(t=>t.tabIndex===0)).toHaveLength(1);
      const panel=screen.getByRole("tabpanel");
      expect(within(panel).getByText(story.steps[0].object)).toBeVisible();
      expect(v.container.querySelectorAll("a,form,input,canvas,iframe")).toHaveLength(0);
      for(let i=0;i<2;i++){
        fireEvent.click(screen.getByRole("button",{name:new RegExp(story.steps[i].next)}));
        expect(within(panel).getByText(story.steps[i+1].object)).toBeVisible();
        expect(within(panel).getByText(story.steps[i+1].context)).toBeVisible();
      }
      fireEvent.click(screen.getByRole("button",{name:copy.replay}));
      expect(screen.getByRole("tab",{name:new RegExp(story.steps[0].tab)})).toHaveAttribute("aria-selected","true");
      expect(fakeFetch).not.toHaveBeenCalled();
      v.unmount();vi.unstubAllGlobals();
    }
  });
  it("supports three visible steps, arrow keys, Home/End and roving focus without changing routes",()=>{
    render(withI18n(<StakeholderStoryboard role="host"/>));
    const tabs=screen.getAllByRole("tab");
    tabs[0].focus();fireEvent.keyDown(tabs[0],{key:"ArrowRight"});
    expect(tabs[1]).toHaveFocus();expect(tabs[1]).toHaveAttribute("aria-selected","true");
    expect(screen.getByRole("tabpanel")).toHaveAttribute("aria-labelledby",tabs[1].id);
    expect(screen.getByText("What a guest sees")).toBeVisible();
    expect(screen.getByText("Guest action: View event and RSVP")).toBeVisible();
    fireEvent.keyDown(tabs[1],{key:"End"});expect(tabs[2]).toHaveFocus();
    expect(screen.getByText("At the door · check-in confirmed by Maya (example)")).toBeVisible();
    fireEvent.keyDown(tabs[2],{key:"Home"});expect(tabs[0]).toHaveFocus();
    expect(screen.getByRole("button",{name:"Previous step"})).toBeDisabled();
  });
});
