export default function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex h-full flex-col overflow-y-auto">
      {children}
    </div>
  );
}
