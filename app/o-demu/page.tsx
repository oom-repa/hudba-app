import { permanentRedirect } from "next/navigation";

/** Ostatní dema mají stránku o demu na /o-demu, tady je na /demo. */
export default function AboutDemoRedirect() {
  permanentRedirect("/demo");
}
