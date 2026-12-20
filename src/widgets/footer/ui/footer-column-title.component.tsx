// interface
interface IProps { children: string }

// component
function FooterColumnTitleComponent({ children }: IProps) {
  // return
  return <h3 className="border-b border-border pb-3 text-xs font-semibold uppercase tracking-wider text-muted">{children}</h3>;
}

export default FooterColumnTitleComponent;
