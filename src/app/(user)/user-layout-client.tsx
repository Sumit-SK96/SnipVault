"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarProvider,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuSub,
} from "@/components/ui/sidebar";
import "@/styles/globals.css";
import {
  Bookmark,
  Search,
  Sparkles,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  Plus,
  BarChart,
  CreditCard,
  RefreshCw,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Toaster, toast } from "sonner";
import { CreateFolderDialog } from "@/components/create-folder-dialog";
import LoginLogoutButton from "@/components/LoginLogoutButton";
import { useAuth } from "@/hooks/useAuth";
import type { Board, Folder } from "@prisma/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface UserLayoutClientProps {
  children: React.ReactNode;
}

// Memoized MyBoardsDropdown component
const MyBoardsDropdown = React.memo(function MyBoardsDropdown() {
  const [state, setState] = useState({
    isCreateFolderDialogOpen: false,
    isCreateBoardDialogOpen: false,
    folders: [] as Folder[],
    mappedData: [] as { folder: Folder; boards: Board[] }[],
    isFolderOpen: null as string | null,
    isLoading: true,
    selectedFolder: "",
    boardName: "",
    isCreatingFolder: false,
    folderName: "",
  });

  const { user } = useAuth();

  const fetchData = useCallback(async () => {
    if (!user) return;

    setState(prev => ({ ...prev, isLoading: true }));

    try {
      // Fetch folders
      const foldersResponse = await fetch(`/api/folders?userId=${user.id}`);
      const foldersData = (await foldersResponse.json()) as Folder[];

      // Fetch boards for each folder
      const boardsPromises = foldersData.map(async (folder) => {
        const response = await fetch(`/api/boards?folderId=${folder.id}`);
        const boardsData = (await response.json()) as Board[];
        return { folder, boards: boardsData };
      });

      const folderBoardsData = await Promise.all(boardsPromises);
      
      setState(prev => ({
        ...prev,
        folders: foldersData,
        mappedData: folderBoardsData,
        isLoading: false,
      }));
    } catch (error) {
      console.error("Error fetching data:", error);
      setState(prev => ({ ...prev, isLoading: false }));
    }
  }, [user, state.folderName, state.boardName, state.selectedFolder]);

  const handleCreateFolder = useCallback(async () => {
    if (!state.folderName.trim()) {
      toast.error("Please enter a folder name");
      return;
    }

    setState(prev => ({ ...prev, isCreatingFolder: true }));
    try {
      const response = await fetch("/api/folders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          name: state.folderName.trim(),
          userId: user?.id
        }),
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      toast.success("Folder created successfully");
      setState(prev => ({
        ...prev,
        folderName: "",
        isCreateFolderDialogOpen: false,
        isCreatingFolder: false,
      }));
      void fetchData();
    } catch (error) {
      console.error("Failed to create folder:", error);
      toast.error("Failed to create folder");
      setState(prev => ({ ...prev, isCreatingFolder: false }));
    }
  }, [state.folderName, user?.id, fetchData]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const handleCreateBoard = useCallback(async () => {
    if (!state.boardName.trim() || !state.selectedFolder) return;

    try {
      const response = await fetch("/api/boards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: state.boardName.trim(),
          folderId: state.selectedFolder,
          visibility: "PRIVATE",
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create board");
      }

      toast.success("Board created successfully");
      setState(prev => ({
        ...prev,
        boardName: "",
        isCreateBoardDialogOpen: false,
      }));
      void fetchData();
    } catch (error) {
      console.error("Error creating board:", error);
      toast.error("Failed to create board");
    }
  }, [state.boardName, state.selectedFolder, fetchData]);

  const updateState = useCallback((updates: Partial<typeof state>) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  const renderFolderContent = useMemo(() => {
    if (state.isLoading) {
      return (
        <div className="flex flex-col gap-2 w-full">
          <div className="flex flex-col w-full">
            <div className="flex flex-row items-center gap-2 my-2 cursor-not-allowed">
              <div className="w-full h-6 bg-gray-200 rounded-sm animate-pulse"></div>
            </div>
            <div className="ml-6 flex flex-col gap-2">
              {[...Array(3)].map((_, boardIndex) => (
                <div key={boardIndex} className="text-sm text-gray-600 flex flex-row items-center gap-2">
                  <div className="w-full h-4 bg-gray-200 rounded-sm animate-pulse"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    return state.mappedData.map(({ folder, boards }) => (
      <div key={folder.id} className="flex flex-col w-full">
        <div
          className="flex flex-row items-center gap-2 my-2 cursor-pointer"
          onClick={() => updateState({ isFolderOpen: state.isFolderOpen === folder.id ? null : folder.id })}
        >
          {state.isFolderOpen === folder.id ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
          <span className="flex-1">{folder.name}</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              updateState({
                selectedFolder: folder.id,
                isCreateBoardDialogOpen: true,
              });
            }}
            className="rounded-md p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
            title="Create new board in this folder"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
        {state.isFolderOpen === folder.id && (
          <div className="ml-6 flex flex-col gap-2">
            {boards.map((board) => (
              <Link
                key={board.id}
                href={`/my-boards/${board.id}`}
                className="text-sm text-gray-600 flex flex-row items-center gap-2 hover:text-violet-500"
              >
                <LayoutGrid className="h-4 w-4" />
                {board.name}
              </Link>
            ))}
          </div>
        )}
      </div>
    ));
  }, [state.isLoading, state.mappedData, state.isFolderOpen, updateState]);

  return (
    <div className="w-full">
      <SidebarMenu>
        <SidebarMenuItem>
          <div className="flex w-full items-center justify-between px-3 py-2">
            <Link
              href="/my-boards"
              type="button"
              className="flex items-center rounded-md text-gray-600 hover:bg-gray-100 focus:outline-none"
              aria-expanded={true}
              aria-controls="my-boards-dropdown"
            >
              <Bookmark className="mr-2 h-4 w-4" />
              Folders
            </Link>
            <div className="flex gap-1">
              <button
                onClick={() => updateState({ isCreateFolderDialogOpen: true })}
                className="rounded-md p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                title="Create new folder"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        </SidebarMenuItem>
        <li id="my-boards-dropdown" className="w-full">
          <SidebarMenuSub>
            <div className="flex flex-col gap-2">
              <div className="flex flex-col items-start gap-2">
                {renderFolderContent}
              </div>
            </div>
          </SidebarMenuSub>
        </li>
      </SidebarMenu>

      <CreateFolderDialog
        open={state.isCreateFolderDialogOpen}
        onClose={() => updateState({ isCreateFolderDialogOpen: false })}
      />

      <Dialog
        open={state.isCreateFolderDialogOpen}
        onOpenChange={(open) => updateState({ isCreateFolderDialogOpen: open })}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Folder</DialogTitle>
            <DialogDescription>Create a new folder to organize your boards</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label htmlFor="createFolderName" className="text-sm font-medium">
                Folder Name
              </label>
              <Input
                id="createFolderName"
                value={state.folderName}
                onChange={(e) => updateState({ folderName: e.target.value })}
                placeholder="Enter folder name"
                disabled={state.isCreatingFolder}
              />
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => updateState({ isCreateFolderDialogOpen: false })}
              disabled={state.isCreatingFolder}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleCreateFolder}
              disabled={!state.folderName.trim() || state.isCreatingFolder}
            >
              {state.isCreatingFolder ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Folder'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={state.isCreateBoardDialogOpen}
        onOpenChange={(open) => updateState({ isCreateBoardDialogOpen: open })}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create a new board</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label htmlFor="board-name" className="text-sm font-medium">
                Board name
              </label>
              <Input
                id="board-name"
                value={state.boardName}
                onChange={(e) => updateState({ boardName: e.target.value })}
                placeholder="Enter board name"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => updateState({ boardName: "", isCreateBoardDialogOpen: false })}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateBoard}
              disabled={!state.boardName.trim()}
            >
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
});

export function UserLayoutClient({ children }: UserLayoutClientProps) {
  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <Link href="/">
            <Image
              src="/narra-logo-full.svg"
              alt="Narra Logo"
              width={100}
              height={100}
              className="h-full w-1/2 object-contain p-2"
            />
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <div className="px-3 py-2">
              <nav className="space-y-1">
                <Link
                  href="/dashboard"
                  className="bg-aura-primary/10 text-aura-primary flex items-center space-x-2 rounded-md px-3 py-2"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Curated Content</span>
                </Link>
                <Link
                  href="/discover"
                  className="flex items-center space-x-2 rounded-md px-3 py-2 text-gray-600 hover:bg-gray-100"
                >
                  <Search className="h-4 w-4" />
                  <span>Discover</span>
                </Link>
                <Link
                  href="/following"
                  className="flex items-center space-x-2 rounded-md px-3 py-2 text-gray-600 hover:bg-gray-100"
                >
                  <BarChart className="h-4 w-4" />
                  <span>Following</span>
                </Link>
                <Link
                  href="/payment-dashboard"
                  className="flex items-center space-x-2 rounded-md px-3 py-2 text-gray-600 hover:bg-gray-100"
                >
                  <CreditCard className="h-4 w-4" />
                  <span>User Plans</span>
                </Link>
                <MyBoardsDropdown />
              </nav>
            </div>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <div className="flex flex-col gap-2 p-4">
            <Link
              href="/settings"
              className="bg-background hover:bg-accent hover:text-accent-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50 border shadow-xs p-1.5 text-center rounded-md"
            >
              Settings
            </Link>
            <LoginLogoutButton />
          </div>
        </SidebarFooter>
      </Sidebar>
      {children}
    </SidebarProvider>
  );
} 