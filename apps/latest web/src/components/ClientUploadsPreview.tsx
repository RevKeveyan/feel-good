import { useEffect, useRef, useState } from "react";
import { ClientUploads, type ClientUpload } from "@/components/ClientUploads";

export function ClientUploadsPreview() {
  const [files, setFiles] = useState<ClientUpload[]>([]);
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  return <ClientUploads preview files={files} onUpload={async (file) => {
    const url = URL.createObjectURL(file);
    urls.current.push(url);
    setFiles((previous) => [...previous, { id: crypto.randomUUID(), file_name: file.name, url }]);
  }} />;
}