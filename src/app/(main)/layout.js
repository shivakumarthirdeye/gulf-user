import MainLayout from "@/layouts/MainLayout";

export default function WebsiteLayout({ children, modal }) {
  return (
    <MainLayout>
      {children}
      {modal}
    </MainLayout>
  );
}
