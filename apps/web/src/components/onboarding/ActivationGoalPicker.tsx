import { activationChoices } from "@promorang/shared";
import { useI18n } from "@/i18n/I18nContext";
import type { TranslationKey } from "@/i18n/translations";
export function ActivationGoalPicker({role,value,onChange,disabled}:{role:string;value:string;onChange:(id:string)=>void;disabled?:boolean}) {
  const {t}=useI18n();
  return <fieldset disabled={disabled} className="grid gap-2 sm:grid-cols-2"><legend className="sr-only">{t("activation.title")}</legend>
    {activationChoices(role).map(choice=><label key={choice.id} className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border bg-card text-card-foreground p-4 focus-within:ring-2 focus-within:ring-primary ${value===choice.id?"border-primary":"border-border"}`}>
      <input type="radio" name="objective" value={choice.id} checked={value===choice.id} onChange={()=>onChange(choice.id)} className="accent-primary"/><span className="text-sm font-medium">{t(`activation.${choice.id}` as TranslationKey)}</span>
    </label>)}</fieldset>;
}
