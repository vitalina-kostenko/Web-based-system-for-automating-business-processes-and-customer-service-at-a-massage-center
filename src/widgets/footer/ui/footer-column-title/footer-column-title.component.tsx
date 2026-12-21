import type { FC } from "react";

// interface
interface IProps { children: string }

// component
const FooterColumnTitleComponent: FC<Readonly<IProps>> = (props) => {
  const { children } = props;

  // return
  return <h3 className="border-b border-border pb-3 text-xs font-semibold uppercase tracking-wider text-muted">{children}</h3>;
};

export default FooterColumnTitleComponent;
