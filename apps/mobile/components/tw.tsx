/**
 * Web-identical building blocks. Each component takes the same Tailwind class string
 * the web markup uses (`cls`) and renders it through `lib/tw.ts`.
 *
 *  V      → <div>/<section>/<button> (pass onPress for buttons), with CSS-style text inheritance
 *  T      → text element (<p>, <span>, <h1>…); `h` marks h1/h2 for the PageLogoRow title rule
 *  Btn    → shadcn `Button` (variants: default, outline, secondary, ghost, link; sizes: default, sm, lg, icon)
 *  Field  → raw <input>/<textarea> with its own classes; Input/TextArea add shadcn's base classes
 */
import {
  Children,
  cloneElement,
  createContext,
  Fragment,
  isValidElement,
  useContext,
  useState,
  type ComponentType,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Check, ChevronDown } from "@/components/ui/icons";
import { ROOT_TEXT, mergeText, resolve, textStyle, twColors, type TextProps } from "@/lib/tw";

const TextCtx = createContext<TextProps>(ROOT_TEXT);
const LogoRowCtx = createContext(false);
const ButtonIconSizeCtx = createContext<number | undefined>(undefined);

export function useTw(cls?: string, containerWidth?: number) {
  const { width } = useWindowDimensions();
  return resolve(cls, width, containerWidth);
}

function flattenChildren(children: ReactNode): ReactNode[] {
  const out: ReactNode[] = [];
  Children.forEach(children, (child) => {
    if (child === null || child === undefined || child === false || child === true || child === "") return;
    if (isValidElement(child) && child.type === Fragment) out.push(...flattenChildren((child.props as { children?: ReactNode }).children));
    else out.push(child);
  });
  return out;
}

/** Strings and numbers placed directly in a view become text, like in the DOM. */
function wrapText(nodes: ReactNode[]): ReactNode[] {
  const out: ReactNode[] = [];
  let run: Array<string | number> = [];
  const flush = () => {
    const content = run.join("").replace(/[\t\n\f\r ]+/g, " ").trim();
    if (content) out.push(<T key={`t${out.length}`}>{content}</T>);
    run = [];
  };
  for (const node of nodes) {
    if (typeof node === "string" || typeof node === "number") run.push(node);
    else { flush(); out.push(node); }
  }
  flush();
  return out;
}

function withStyle(node: ReactNode, style: ViewStyle, key: string | number): ReactNode {
  if (isValidElement(node)) {
    const el = node as ReactElement<{ style?: StyleProp<ViewStyle> }>;
    return cloneElement(el, { key: el.key ?? key, style: [el.props.style, style] });
  }
  return node;
}

type VProps = {
  cls?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  pressedCls?: string;
  accessibilityLabel?: string;
  selected?: boolean;
  containerWidth?: number;
  onLayout?: (event: LayoutChangeEvent) => void;
};

export function V({ cls, style, children, onPress, disabled, pressedCls, accessibilityLabel, selected, containerWidth, onLayout }: VProps) {
  const r = useTw(cls, containerWidth);
  const pressed = useTw(pressedCls);
  const parent = useContext(TextCtx);
  if (r.hidden) return null;
  const text = mergeText(parent, r.text);
  let nodes = wrapText(flattenChildren(children));
  const view: Record<string, unknown> & ViewStyle = { ...(r.view as Record<string, unknown>) };

  if (r.divideY || r.divideX) {
    nodes = nodes.map((n, i) => (i === 0 ? n : withStyle(n, r.divideY ? { borderTopWidth: 1, borderTopColor: r.divideY } : { borderLeftWidth: 1, borderLeftColor: r.divideX! }, i)));
  }

  let body: ReactNode = nodes;
  if (r.grid) {
    const cols = r.grid.cols.length ? r.grid.cols : (["fr"] as const);
    const rows: ReactNode[][] = [];
    for (let i = 0; i < nodes.length; i += cols.length) rows.push(nodes.slice(i, i + cols.length));
    const align = view.alignItems as ViewStyle["alignItems"];
    delete (view as Record<string, unknown>).alignItems;
    delete (view as Record<string, unknown>).justifyContent;
    body = rows.map((row, ri) => (
      <View key={ri} style={{ flexDirection: "row", columnGap: r.grid!.colGap, marginTop: ri === 0 ? 0 : r.grid!.rowGap, alignItems: align ?? "stretch" }}>
        {cols.map((kind, ci) => {
          const cell = row[ci];
          const cellStyle: ViewStyle = kind === "fr" ? { flex: 1, flexBasis: 0, minWidth: 0 } : { flexShrink: 0 };
          return (
            <View key={ci} style={cellStyle}>
              {cell !== undefined ? withStyle(cell, align ? {} : { flexGrow: 1 }, ci) : null}
            </View>
          );
        })}
      </View>
    ));
    (view as Record<string, unknown>).flexDirection = "column";
  }

  const content = <TextCtx.Provider value={text}>{body}</TextCtx.Provider>;
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled: !!disabled, selected }}
        disabled={disabled}
        onPress={onPress}
        onLayout={onLayout}
        style={({ pressed: isPressed }) => [view, style, isPressed && (pressedCls ? pressed.view : { opacity: 0.85 })]}
      >
        {r.gradient ? <LinearGradient pointerEvents="none" colors={r.gradient.colors as [string, string, ...string[]]} start={r.gradient.start} end={r.gradient.end} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: view.borderRadius }} /> : null}
        {content}
      </Pressable>
    );
  }
  if (r.gradient) {
    return (
      <LinearGradient colors={r.gradient.colors as [string, string, ...string[]]} start={r.gradient.start} end={r.gradient.end} style={[view, style]} onLayout={onLayout}>
        {content}
      </LinearGradient>
    );
  }
  return <View style={[view, style]} accessibilityLabel={accessibilityLabel} onLayout={onLayout}>{content}</View>;
}

type TProps = {
  cls?: string;
  style?: StyleProp<TextStyle>;
  children?: ReactNode;
  /** h1/h2: inside a PageLogoRow the web shrinks every heading to clamp(1rem,4.6vw,1.75rem). */
  h?: boolean;
  numberOfLines?: number;
  onPress?: () => void;
};

export function T({ cls, style, children, h, numberOfLines, onPress }: TProps) {
  const r = useTw(cls);
  const { width } = useWindowDimensions();
  const parent = useContext(TextCtx);
  const inLogoRow = useContext(LogoRowCtx);
  if (r.hidden) return null;
  let p = mergeText(parent, r.text);
  if (h && inLogoRow) {
    const size = p.important?.size ? p.size ?? 16 : Math.min(28, Math.max(16, width * 0.046));
    p = {
      ...p,
      size,
      lineHeight: p.important?.lineHeight ? p.lineHeight : size * 1.15,
      lineHeightRatio: p.important?.lineHeight ? p.lineHeightRatio : undefined,
      trackingEm: p.important?.tracking ? p.trackingEm : -0.035,
    };
  }
  const ts = textStyle(p);
  const box = r.view as TextStyle;
  return (
    <TextCtx.Provider value={p}>
      <Text style={[ts, box, style]} numberOfLines={numberOfLines ?? r.lineClamp} onPress={onPress}>
        {children}
      </Text>
    </TextCtx.Provider>
  );
}

/** Lucide icon that takes `currentColor` and the button default `size-4`. */
export function I({ as: Icon, cls, size, color, strokeWidth = 2 }: { as: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>; cls?: string; size?: number; color?: string; strokeWidth?: number }) {
  const r = useTw(cls);
  const parent = useContext(TextCtx);
  const buttonIconSize = useContext(ButtonIconSizeCtx);
  if (r.hidden) return null;
  const text = mergeText(parent, r.text);
  const px = size ?? buttonIconSize ?? r.icon ?? (typeof r.view.width === "number" ? r.view.width : 24);
  return <Icon size={px} color={color ?? text.color ?? "#000"} strokeWidth={strokeWidth} />;
}

/* ------------------------------------------------------------------ shadcn Button */

const BUTTON_BASE = "flex-row items-center justify-center gap-2 rounded-md text-sm font-medium";
const BUTTON_VARIANT = {
  default: "bg-primary text-primary-foreground shadow",
  destructive: "bg-destructive text-destructive-foreground shadow-sm",
  outline: "border border-input bg-background shadow-sm",
  secondary: "bg-secondary text-secondary-foreground shadow-sm",
  ghost: "",
  link: "text-primary",
} as const;
const BUTTON_SIZE = { default: "h-11 px-4 py-2", sm: "h-10 rounded-md px-3 text-xs", lg: "h-12 rounded-md px-8", icon: "h-11 w-11" } as const;

export type BtnVariant = keyof typeof BUTTON_VARIANT;

export function Btn({
  variant = "default",
  size = "default",
  cls = "",
  onPress,
  disabled,
  loading,
  children,
  accessibilityLabel,
  selected,
  style,
}: {
  variant?: BtnVariant;
  size?: keyof typeof BUTTON_SIZE;
  cls?: string;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  children?: ReactNode;
  accessibilityLabel?: string;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const full = `${BUTTON_BASE} ${BUTTON_VARIANT[variant]} ${BUTTON_SIZE[size]} ${cls}`;
  const r = useTw(full);
  const parent = useContext(TextCtx);
  if (r.hidden) return null;
  const inactive = disabled || loading;
  const keepOpacity = cls.includes("disabled:opacity-100");
  const baseText = mergeText(parent, r.text);
  // Web hover state (`hover:bg-secondary hover:text-secondary-foreground`) shown while pressed.
  const pressedText = variant === "link" ? baseText : { ...baseText, color: twColors["secondary-foreground"] };
  const kids = wrapText(flattenChildren(children)).map((n, i) => (isValidElement(n) ? cloneElement(n as ReactElement, { key: (n as ReactElement).key ?? i }) : n));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!inactive, selected }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        r.view,
        { flexDirection: (r.view.flexDirection as ViewStyle["flexDirection"]) ?? "row" },
        style,
        pressed && variant !== "link" && { backgroundColor: twColors.secondary },
        inactive && !keepOpacity && { opacity: 0.5 },
      ]}
    >
      {({ pressed }) => (
        <TextCtx.Provider value={pressed ? pressedText : baseText}>
          <ButtonIconSizeCtx.Provider value={16}>
            {loading ? <ActivityIndicator color={baseText.color} /> : kids}
          </ButtonIconSizeCtx.Provider>
        </TextCtx.Provider>
      )}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ inputs */

type FieldProps = Omit<TextInputProps, "style"> & { cls?: string; style?: StyleProp<TextStyle>; ref?: Ref<unknown> };

/** A raw <input>/<textarea> styled only by its own classes (plus browser text defaults). */
export function Field({ cls, style, multiline, ref, ...props }: FieldProps) {
  const r = useTw(cls);
  const { width } = useWindowDimensions();
  const p = mergeText(ROOT_TEXT, r.text);
  if (width < 640) p.size = 16;
  const ts = textStyle(p);
  return (
    <TextInput
      ref={ref as never}
      placeholderTextColor={twColors["muted-foreground"]}
      multiline={multiline}
      textAlignVertical={multiline ? "top" : "center"}
      style={[ts, { lineHeight: multiline ? ts.lineHeight : undefined, paddingTop: r.view.paddingTop ?? r.view.paddingVertical ?? (multiline ? 8 : undefined) }, r.view as TextStyle, style]}
      {...props}
    />
  );
}

/** shadcn `Input`: h-11 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm. */
export function Input({ cls = "", ...props }: FieldProps) {
  return <Field cls={`h-11 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm md:h-9 md:text-sm ${cls}`} {...props} />;
}

export function Label({ cls, children }: { cls?: string; children?: ReactNode }) {
  return <V cls={cls}>{children}</V>;
}

/** shadcn `Checkbox`: size-4 rounded-sm border border-primary, filled primary when checked. */
export function Checkbox({ checked, onChange, accessibilityLabel }: { checked: boolean; onChange: (checked: boolean) => void; accessibilityLabel?: string }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked }}
      hitSlop={14}
      onPress={() => onChange(!checked)}
      style={{ width: 16, height: 16, borderRadius: 12 > 4 ? 4 : 12, borderWidth: 1, borderColor: twColors.primary, backgroundColor: checked ? twColors.primary : "transparent", alignItems: "center", justifyContent: "center" }}
    >
      {checked ? <Check size={14} color="#FFFFFF" strokeWidth={2.5} /> : null}
    </Pressable>
  );
}

/** Native stand-in for <select>/shadcn Select: a field that opens a list sheet. */
export function Select({ value, options, onChange, placeholder, cls = "min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-base", accessibilityLabel }: {
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
  placeholder?: string;
  cls?: string;
  accessibilityLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <>
      <V cls={`flex-row items-center justify-between gap-2 ${cls}`} onPress={() => setOpen(true)} accessibilityLabel={accessibilityLabel}>
        <T cls={current ? "flex-1" : "flex-1 text-muted-foreground"} numberOfLines={1}>{current?.label ?? placeholder ?? "Choose"}</T>
        <I as={ChevronDown} cls="size-4 text-muted-foreground" />
      </V>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" }} onPress={() => setOpen(false)}>
          <Pressable style={{ backgroundColor: twColors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: "70%", paddingBottom: 32 }} onPress={() => undefined}>
            <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
              {options.map((o) => (
                <V key={o.value} cls={`min-h-11 flex-row items-center justify-between rounded-xl px-4 py-3 ring-1 ${o.value === value ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-foreground/10"}`} onPress={() => { onChange(o.value); setOpen(false); }}>
                  <T cls="flex-1 text-sm">{o.label}</T>
                  {o.value === value ? <I as={Check} cls="size-4" /> : null}
                </V>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

/* ------------------------------------------------------------------ brand */

const LOGO = require("../assets/brand/tfgs-wordmark.png");
// Wordmark bounds inside the 1200×1200 artwork, so the logo is cropped like the web PNG.
const LOGO_BOX = { x: 50, y: 345, w: 1060, h: 495, full: 1200 };

/** Web `BrandLogo`: `h-8 w-auto min-[380px]:h-9` (32px, 36px from 380px wide). */
export function BrandLogo({ height }: { height?: number }) {
  const { width } = useWindowDimensions();
  const h = height ?? (width >= 380 ? 36 : 32);
  const scale = h / LOGO_BOX.h;
  return (
    <View accessibilityRole="image" accessibilityLabel="The Feel Good Society" style={{ width: LOGO_BOX.w * scale, height: h, overflow: "hidden" }}>
      <Image source={LOGO} style={{ position: "absolute", width: LOGO_BOX.full * scale, height: LOGO_BOX.full * scale, left: -LOGO_BOX.x * scale, top: -LOGO_BOX.y * scale }} resizeMode="contain" />
    </View>
  );
}

/** Web `PageLogoRow`: `grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3` with the logo on the right. */
export function PageLogoRow({ children, cls = "" }: { children?: ReactNode; cls?: string }) {
  return (
    <LogoRowCtx.Provider value>
      <V cls={`grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 ${cls}`}>
        <V cls="min-w-0">{children}</V>
        <BrandLogo />
      </V>
    </LogoRowCtx.Provider>
  );
}

/** Web `Kicker` style used everywhere: font-mono text-[10px] uppercase tracking-widest. */
export function Mono({ cls = "", children }: { cls?: string; children?: ReactNode }) {
  return <T cls={`font-mono text-[10px] uppercase tracking-widest ${cls}`}>{children}</T>;
}
