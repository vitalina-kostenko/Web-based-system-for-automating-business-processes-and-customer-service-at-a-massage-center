import type { FC } from "react";

// interface
interface IProps { children: string }

// component
const FooterColumnTitleComponent: FC<Readonly<IProps>> = (props) => {
  const { children } = props;

  // return
  return <h2 className="border-b border-border pb-3 text-xs font-semibold uppercase tracking-wider text-muted">{children}</h2>;
};

export default FooterColumnTitleComponent;
