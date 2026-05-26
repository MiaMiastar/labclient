export function TitleBar() {
  return (
    <div className="titlebar">
      <div className="titlebar-lights" aria-hidden="true">
        <span className="titlebar-light titlebar-light--close" />
        <span className="titlebar-light titlebar-light--minimize" />
        <span className="titlebar-light titlebar-light--maximize" />
      </div>
      <span className="titlebar-title">上海AILab</span>
      <span className="titlebar-spacer" aria-hidden="true" />
    </div>
  );
}
