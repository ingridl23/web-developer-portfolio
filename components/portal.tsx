"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const subscribe = () => () => {};

/**
 * Renderiza su contenido directamente en <body>.
 * Se usa en modales y popovers para que no queden atrapados en el contexto de
 * apilado (z-index) de la sección donde se declaran: sin esto, la barra de
 * navegación fija les queda por encima y tapa, por ejemplo, el botón de cerrar.
 */
export function Portal({ children }: { children: React.ReactNode }) {
  // true en el navegador, false durante el render en el servidor (donde no hay document)
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  return isClient ? createPortal(children, document.body) : null;
}
