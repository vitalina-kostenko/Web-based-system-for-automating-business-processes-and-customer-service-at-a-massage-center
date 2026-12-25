import type { FC } from "react";
import { CertificateDetailsModule } from "@/modules/certificate-details";

// interface
interface IProps { params: Promise<{ id: string }> }

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { params } = props;
  const { id } = await params;

  return <CertificateDetailsModule id={id} />;
};

export default Page;
