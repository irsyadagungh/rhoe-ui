import type { ReactNode } from "react";
import { CodeBlock } from "@/registry/components/code-block/code-block";
import { ExpandableCard } from "@/registry/components/expandable-card/expandable-card";
import { AnimatedListExample } from "./previews/animated-list";
import { BadgeExample } from "./previews/badge";
import { AvatarExample, AvatarInfoSandbox } from "./previews/avatar";
import { BarChartSandbox } from "./previews/bar-chart";
import { DonutChartSandbox } from "./previews/donut-chart";
import { ButtonExample } from "./previews/button";
import { CalendarSandbox } from "./previews/calendar";
import { AppDrawerSandbox } from "./previews/app-drawer";
import { BottomSheetSandbox } from "./previews/bottom-sheet";
import { DatePickerSandbox } from "./previews/date-picker";
import { DateRangePickerSandbox } from "./previews/date-range-picker";
import { TimePickerSandbox } from "./previews/time-picker";
import { TimeRangePickerSandbox } from "./previews/time-range-picker";
import { WheelClockSandbox } from "./previews/wheel-clock";
import { CheckboxSandbox } from "./previews/checkbox";
import { CurrencyInputExample } from "./previews/currency-input";
import { CurvedCarouselExample } from "./previews/curved-carousel";
import { DialogSandbox } from "./previews/dialog";
import { DropdownMenuSandbox } from "./previews/dropdown-menu";
import { ExpandingSearchSandbox } from "./previews/expanding-search";
import { IconMorphExample } from "./previews/icon-morph";
import { UploadManagerExample } from "./previews/upload-manager";
import { DynamicListInputExample } from "./previews/dynamic-list-input";
import { PricingCardExample } from "./previews/pricing-card";
import { InputExample } from "./previews/input";
import { LoadingIndicatorExample } from "./previews/loading-indicator";
import { LineChartSandbox } from "./previews/line-chart";
import { MeterSandbox } from "./previews/meter";
import { ModalSandbox } from "./previews/modal";
import { NavigationExample } from "./previews/navigation";
import { NumberInputExample } from "./previews/number-input";
import { PasswordStrengthExample } from "./previews/password-strength";
import { PopoverSandbox } from "./previews/popover";
import { RadioSandbox } from "./previews/radio";
import { SelectSandbox } from "./previews/select";
import { SwitchSandbox } from "./previews/switch";
import { TableSandbox } from "./previews/table";
import { TextareaSandbox } from "./previews/textarea";
import { TextAnimationExample } from "./previews/text-animation";
import { ToastSandbox } from "./previews/toast";
import { TooltipExample } from "./previews/tooltip";
import { VerificationCodeExample } from "./previews/verification-code";
import { SegmentedControlSandbox } from "./previews/segmented-control";
import { TagInputSandbox } from "./previews/tag-input";
import { SliderSandbox } from "./previews/slider";
import { AccordionSandbox } from "./previews/accordion";
import { SkeletonSandbox } from "./previews/skeleton";
import { EmptyStateSandbox } from "./previews/empty-state";
import { AlertSandbox } from "./previews/alert";
import { ProgressSandbox } from "./previews/progress";
import { BreadcrumbSandbox } from "./previews/breadcrumb";
import { PaginationSandbox } from "./previews/pagination";
import { StepperSandbox } from "./previews/stepper";
import { CommandPaletteSandbox } from "./previews/command-palette";
import { AvatarGroupSandbox } from "./previews/avatar-group";
import { CardSandbox } from "./previews/card";
import { MediaCardSandbox } from "./previews/media-card";
import { MetricCardSandbox } from "./previews/metric-card";
import { ColorPickerSandbox } from "./previews/color-picker";
import { HoldConfirmSandbox } from "./previews/hold-confirm";
import { SignatureSandbox } from "./previews/signature";
import { AtomSandbox } from "./previews/atom";
import { QuoteBlockExample } from "./previews/quote-block";
import { JsonViewerExample } from "./previews/json-viewer";
import { TodoCalendarSandbox } from "../blocks/previews/todo-calendar";
import { AuthFormExample } from "../blocks/previews/auth-form";
import { RealtimeLineChartExample } from "../blocks/previews/realtime-line-chart";
import { InviteModalSandbox } from "../blocks/previews/invite-modal";
import { AiPromptComposerSandbox } from "../blocks/previews/ai-prompt-composer";
import type { ComponentPreviewVariant } from "./component-preview";

export interface PreviewDefinition {
  preview?: ReactNode;
  sandbox?: ReactNode;
  variants?: ComponentPreviewVariant[];
  showReplay?: boolean;
}

const codePreview = `import { Badge } from "@/components/ui/badge";
type StatusProps = { ready: boolean };
export function Status({ ready }: StatusProps) {
  const label = ready ? "Deployment ready" : "Preparing deployment";
  return (
    <Badge tone={ready ? "success" : "neutral"}>
      {label}
    </Badge>
  );
}`;

/**
 * IMPORTANT FOR AGENTS / DEVELOPERS:
 * Whenever you add a new FREE component without a preview video to `getComponentPreview` below,
 * you MUST also add its slug to `INLINE_PREVIEWS` in `services/catalog/catalog.service.ts`
 * so Studio allows saving and publishing the item with `previewType: "INLINE"`.
 */
export function getComponentPreview(name: string): PreviewDefinition {
  switch (name) {
    case "upload-manager": return { showReplay: false, variants: [
      { value: "inline", label: "Inline", preview: <UploadManagerExample /> },
      { value: "button", label: "Overlay button", preview: <UploadManagerExample mode="overlay" /> },
      { value: "panel", label: "Overlay panel", preview: <UploadManagerExample mode="overlay" triggerVariant="panel" /> },
    ] };
    case "dynamic-list-input": return { showReplay: false, variants: [
      { value: "outside-filled", label: "Default", preview: <DynamicListInputExample /> },
      { value: "outside-bordered", label: "Bordered", preview: <DynamicListInputExample variant="bordered" /> },
      { value: "inside-filled", label: "Inside", preview: <DynamicListInputExample actionPlacement="inside" /> },
      { value: "inside-bordered", label: "Inside bordered", preview: <DynamicListInputExample actionPlacement="inside" variant="bordered" /> },
    ] };
    case "loading-indicator": return { preview: <LoadingIndicatorExample />, showReplay: false };
    case "avatar": return { showReplay: false, variants: [
      { value: "default", label: "Default", preview: <AvatarExample /> },
      { value: "grouped", label: "Grouped", preview: <AvatarExample grouped /> },
    ] };
    case "avatar-info": return { sandbox: <AvatarInfoSandbox /> };
    case "badge": return { showReplay: false, variants: [
      { value: "filled", label: "Filled", preview: <BadgeExample variant="filled" /> },
      { value: "bordered", label: "Bordered", preview: <BadgeExample variant="bordered" /> },
    ] };
    case "tooltip": return { showReplay: false, variants: [
      { value: "filled", label: "Filled", preview: <TooltipExample variant="filled" /> },
      { value: "bordered", label: "Bordered", preview: <TooltipExample variant="bordered" /> },
    ] };
    case "toast": return { sandbox: <ToastSandbox />, showReplay: false };
    case "meter": return { sandbox: <MeterSandbox />, showReplay: false };
    case "dialog": return { sandbox: <DialogSandbox />, showReplay: false };
    case "modal": return { sandbox: <ModalSandbox />, showReplay: false };
    case "popover": return { sandbox: <PopoverSandbox />, showReplay: false };
    case "switch": return { sandbox: <SwitchSandbox />, showReplay: false };
    case "checkbox": return { sandbox: <CheckboxSandbox />, showReplay: false };
    case "radio": return { sandbox: <RadioSandbox />, showReplay: false };
    case "select": return { sandbox: <SelectSandbox />, showReplay: false };
    case "calendar": return { sandbox: <CalendarSandbox />, showReplay: false };
    case "app-drawer": return { sandbox: <AppDrawerSandbox />, showReplay: false };
    case "bottom-sheet": return { sandbox: <BottomSheetSandbox />, showReplay: false };
    case "date-picker": return { sandbox: <DatePickerSandbox />, showReplay: false };
    case "date-range-picker": return { sandbox: <DateRangePickerSandbox />, showReplay: false };
    case "wheel-clock": return { sandbox: <WheelClockSandbox />, showReplay: false };
    case "time-picker": return { sandbox: <TimePickerSandbox />, showReplay: false };
    case "time-range-picker": return { sandbox: <TimeRangePickerSandbox />, showReplay: false };
    case "line-chart": return { sandbox: <LineChartSandbox />, showReplay: false };
    case "bar-chart": return { sandbox: <BarChartSandbox />, showReplay: false };
    case "donut-chart": return { sandbox: <DonutChartSandbox />, showReplay: false };
    case "table": return { sandbox: <TableSandbox />, showReplay: false };
    case "todo-calendar": return { sandbox: <TodoCalendarSandbox />, showReplay: false };
    case "invite-modal": return { sandbox: <InviteModalSandbox />, showReplay: false };
    case "ai-prompt-composer": return { sandbox: <AiPromptComposerSandbox />, showReplay: false };
    case "quote-block": return { showReplay: false, variants: [
      { value: "rail", label: "Rail", preview: <QuoteBlockExample variant="rail" font="sans" headless /> },
      { value: "surface", label: "Surface", preview: <QuoteBlockExample variant="surface" font="mono" /> },
      { value: "headless", label: "Headless", preview: <QuoteBlockExample variant="surface" font="mono" headless /> },
      { value: "serif", label: "Serif", preview: <QuoteBlockExample variant="rail" font="serif" headless /> },
    ] };
    case "json-viewer": return { showReplay: false, variants: [
      { value: "header", label: "With Header", preview: <JsonViewerExample variant="header" /> },
      { value: "headless", label: "Headless", preview: <JsonViewerExample variant="headless" /> },
    ] };
    case "auth-form": return { showReplay: false, variants: [
      { value: "sign-in", label: "Sign in", preview: <AuthFormExample mode="sign-in" /> },
      { value: "sign-in-link", label: "Forgot · Link", preview: <AuthFormExample mode="sign-in" forgotPasswordVariant="link" /> },
      { value: "sign-in-otp", label: "Forgot · OTP", preview: <AuthFormExample mode="sign-in" forgotPasswordVariant="otp" /> },
      { value: "sign-up", label: "Sign up", preview: <AuthFormExample mode="sign-up" /> },
      { value: "sign-up-otp", label: "Sign up · OTP", preview: <AuthFormExample mode="sign-up" signUpVerificationVariant="otp" /> },
      { value: "sign-up-link", label: "Sign up · Link", preview: <AuthFormExample mode="sign-up" signUpVerificationVariant="link" /> },
    ] };
    case "realtime-line-chart": return { preview: <RealtimeLineChartExample />, showReplay: false };
    case "button": return { showReplay: false, variants: [
      { value: "filled", label: "Filled", preview: <ButtonExample variant="filled" /> },
      { value: "bordered", label: "Bordered", preview: <ButtonExample variant="bordered" /> },
      { value: "text", label: "Text", preview: <ButtonExample variant="text" /> },
      { value: "action", label: "Action", preview: <ButtonExample variant="action" /> },
    ] };
    case "input": return { showReplay: false, variants: [
      { value: "filled", label: "Filled", preview: <InputExample variant="filled" /> },
      { value: "bordered", label: "Bordered", preview: <InputExample variant="bordered" /> },
      { value: "ghost", label: "Ghost", preview: <InputExample variant="ghost" /> },
    ] };
    case "textarea": return { showReplay: false, variants: [
      { value: "filled", label: "Filled", preview: <TextareaSandbox variant="filled" /> },
      { value: "bordered", label: "Bordered", preview: <TextareaSandbox variant="bordered" /> },
      { value: "ghost", label: "Ghost", preview: <TextareaSandbox variant="ghost" /> },
    ] };
    case "password-strength": return { showReplay: false, variants: [
      { value: "filled", label: "Filled", preview: <PasswordStrengthExample variant="filled" /> },
      { value: "bordered", label: "Bordered", preview: <PasswordStrengthExample variant="bordered" /> },
    ] };
    case "verification-code": return { preview: <VerificationCodeExample />, showReplay: false };
    case "currency-input": return { showReplay: false, variants: [
      { value: "filled", label: "Filled", preview: <CurrencyInputExample variant="filled" /> },
      { value: "bordered", label: "Bordered", preview: <CurrencyInputExample variant="bordered" /> },
    ] };
    case "number-input": return { showReplay: false, variants: [
      { value: "filled", label: "Filled", preview: <NumberInputExample variant="filled" /> },
      { value: "bordered", label: "Bordered", preview: <NumberInputExample variant="bordered" /> },
    ] };
    case "animated-list": return { variants: [
      { value: "filled", label: "Filled", preview: <AnimatedListExample variant="filled" /> },
      { value: "bordered", label: "Bordered", preview: <AnimatedListExample variant="bordered" /> },
      { value: "transparent", label: "Transparent", preview: <AnimatedListExample variant="transparent" /> },
    ] };
    case "curved-carousel": return { preview: <CurvedCarouselExample />, showReplay: false };
    case "dropdown-menu": return { sandbox: <DropdownMenuSandbox />, showReplay: false };
    case "expanding-search": return { sandbox: <ExpandingSearchSandbox />, showReplay: false };
    case "icon-morph": return { variants: [
      { value: "path", label: "Path morph", preview: <IconMorphExample /> },
      { value: "fallback", label: "Fallback", preview: <IconMorphExample fallback /> },
    ] };
    case "expandable-card": return { preview: <ExpandableCard title="Deployment" description="Ready to ship">The deployment is configured and ready for review.</ExpandableCard> };
    case "code-block": return { preview: <CodeBlock code={codePreview} filename="example.tsx" language="tsx" previewLines={7} /> };
    case "sidebar-navigation": return { preview: <NavigationExample type="sidebar" /> };
    case "table-of-contents": return { preview: <NavigationExample type="table-of-contents" /> };
    case "tabs": return { variants: [
      { value: "flat-text", label: "Flat · Text", preview: <NavigationExample type="tabs" tabsVariant="flat-text" /> },
      { value: "flat-icon", label: "Flat · Icon", preview: <NavigationExample type="tabs" tabsVariant="flat-icon" /> },
      { value: "grouped-text", label: "Grouped · Text", preview: <NavigationExample type="tabs" tabsVariant="grouped-text" /> },
      { value: "grouped-icon", label: "Grouped · Icon", preview: <NavigationExample type="tabs" tabsVariant="grouped-icon" /> },
    ] };
    case "text-reveal": return { variants: [
      { value: "word", label: "Word", preview: <TextAnimationExample type="reveal" /> },
      { value: "character", label: "Character", preview: <TextAnimationExample type="reveal" revealBy="character" /> },
      { value: "line", label: "Line", preview: <TextAnimationExample type="reveal" revealBy="line" /> },
    ] };
    case "morphing-text": return { preview: <TextAnimationExample type="morph" />, showReplay: false };
    case "scramble-text": return { preview: <TextAnimationExample type="scramble" />, showReplay: false };
    case "rolling-number": return { preview: <TextAnimationExample type="number" />, showReplay: false };
    case "pricing-card": return { showReplay: false, variants: [
      { value: "with-tabs-bordered", label: "With tabs · Bordered", preview: <PricingCardExample tabMode="with-tabs" variant="bordered" /> },
      { value: "with-tabs-filled", label: "With tabs · Filled", preview: <PricingCardExample tabMode="with-tabs" variant="filled" /> },
      { value: "without-tabs-bordered", label: "Without tabs · Bordered", preview: <PricingCardExample tabMode="without-tabs" variant="bordered" /> },
      { value: "without-tabs-filled", label: "Without tabs · Filled", preview: <PricingCardExample tabMode="without-tabs" variant="filled" /> },
    ] };
    case "segmented-control": return { sandbox: <SegmentedControlSandbox />, showReplay: false };
    case "tag-input": return { sandbox: <TagInputSandbox />, showReplay: false };
    case "slider": return { sandbox: <SliderSandbox />, showReplay: false };
    case "color-picker": return { sandbox: <ColorPickerSandbox />, showReplay: false };
    case "accordion": return { sandbox: <AccordionSandbox />, showReplay: false };
    case "skeleton": return { sandbox: <SkeletonSandbox />, showReplay: false };
    case "empty-state": return { sandbox: <EmptyStateSandbox />, showReplay: false };
    case "alert": return { sandbox: <AlertSandbox />, showReplay: false };
    case "progress": return { sandbox: <ProgressSandbox />, showReplay: false };
    case "breadcrumb": return { sandbox: <BreadcrumbSandbox />, showReplay: false };
    case "pagination": return { sandbox: <PaginationSandbox />, showReplay: false };
    case "stepper": return { sandbox: <StepperSandbox />, showReplay: false };
    case "command-palette": return { sandbox: <CommandPaletteSandbox />, showReplay: false };
    case "avatar-group": return { sandbox: <AvatarGroupSandbox />, showReplay: false };
    case "card": return { sandbox: <CardSandbox />, showReplay: false };
    case "media-card": return { sandbox: <MediaCardSandbox />, showReplay: false };
    case "metric-card": return { sandbox: <MetricCardSandbox />, showReplay: false };
    case "hold-confirm": return { sandbox: <HoldConfirmSandbox />, showReplay: false };
    case "signature": return { sandbox: <SignatureSandbox />, showReplay: false };
    case "atom": return { sandbox: <AtomSandbox />, showReplay: false };
    default: return {};
  }
}
