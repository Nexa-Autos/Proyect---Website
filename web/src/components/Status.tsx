export function Loading() {
  return (
    <div className="wrap state" role="status">
      Cargando…
    </div>
  );
}

export function LoadError() {
  return (
    <div className="wrap state" role="alert">
      No pudimos cargar la información. Vuelve a intentarlo en un momento.
    </div>
  );
}
