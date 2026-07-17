import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function Layout() {
  const [sidebarWidth, setSidebarWidth] = useState(256);

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar onWidthChange={setSidebarWidth} />
      <div
        className="flex-1 flex flex-col"
        style={{ marginLeft: `${sidebarWidth}px` }}
      >
        <Topbar />
        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
