import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

const TopBar = () => {
  return (
    <div className="flex items-center justify-between border-b bg-white p-4">
      <div className="flex flex-1 items-center gap-4">
        <div className="relative max-w-md flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform text-gray-400" />
          <Input placeholder="Search saved content..." className="pl-10" />
        </div>
        <div className="hidden items-center gap-2 md:flex">
          <Button variant="outline" size="sm">
            14 days
          </Button>
          <Button variant="outline" size="sm">
            Instagram
          </Button>
          <Button variant="outline" size="sm">
            TikTok
          </Button>
        </div>
      </div>
    </div>
  );
};

export default TopBar;
