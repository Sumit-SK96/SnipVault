"use client";

import { Button } from "@/components/ui/button";
import { Pencil, Plus, Search, Settings2, Trash, FolderPlus, AlertCircle, RefreshCw, X } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState, useCallback } from "react";
import type { Board, Folder } from "@prisma/client";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
  Tabs, TabsList,
  TabsTrigger
} from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function MyBoards() {
  const { user } = useAuth();
  const [folders, setFolders] = useState<Folder[]>([]);
  const [search, setSearch] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState<string>("");
  const [boardName, setBoardName] = useState("");
  const [mappedData, setMappedData] = useState<
    { folder: Folder; boards: Board[] }[]
  >([]);
  const [selectedBoard, setSelectedBoard] = useState<string>("");
  const [visibility, setVisibility] = useState<string>("PRIVATE");
  const [isFolderSettingsDialogOpen, setIsFolderSettingsDialogOpen] =
    useState(false);
  const [isCreateFolderDialogOpen, setIsCreateFolderDialogOpen] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedFolderTab, setSelectedFolderTab] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedBoardData, setSelectedBoardData] = useState<Board | null>(null);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [isDeleteFolderDialogOpen, setIsDeleteFolderDialogOpen] = useState(false);

  // Add filtered boards computation
  const getFilteredBoards = useCallback((folderId: string | null) => {
    if (!folderId) {
      // If no folder selected, show all boards from all folders
      const allBoards = mappedData.flatMap(item => item.boards);
      return allBoards.filter(board => 
        board.name.toLowerCase().includes(search.toLowerCase())
      );
    }
    
    // Find the folder data and filter its boards
    const folderData = mappedData.find(item => item.folder.id === folderId);
    return folderData?.boards.filter(board => 
      board.name.toLowerCase().includes(search.toLowerCase())
    ) ?? [];
  }, [mappedData, search]);

  const filteredBoards = getFilteredBoards(selectedFolderTab);

  const refreshData = async () => {
    setIsRefreshing(true);
    setError(null);
    
    try {
      await fetchData();
      toast.success("Content refreshed");
    } catch (err) {
      setError("Failed to refresh content");
      toast.error("Failed to refresh content");
    } finally {
      setIsRefreshing(false);
    }
  };

  const fetchFolders = async () => {
    if (!user?.id) return;
    
    try {
      const response = await fetch(`/api/folders?userId=${user.id}`);
      
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }
      
      const data = (await response.json()) as Folder[];
      setFolders(data);
      return data;
    } catch (error) {
      console.error("Failed to fetch folders:", error);
      throw error;
    }
  };

  const fetchData = async () => {
    if (!user) return;
    setIsLoading(true);
    setError(null);

    try {
      // Fetch folders
      const foldersData = await fetchFolders();
      
      if (!foldersData || foldersData.length === 0) {
        setMappedData([]);
        setIsLoading(false);
        return;
      }

      // Fetch boards for each folder
      const boardsPromises = foldersData.map(async (folder) => {
        try {
          const response = await fetch(`/api/boards?folderId=${folder.id}`);
          
          if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
          }
          
          const boardsData = (await response.json()) as Board[];
          return { folder, boards: boardsData };
        } catch (error) {
          console.error(`Failed to fetch boards for folder ${folder.id}:`, error);
          return { folder, boards: [] };
        }
      });

      const folderBoardsData = await Promise.all(boardsPromises);
      setMappedData(folderBoardsData);
      
      // Set the first folder as selected if none is selected
      if (folderBoardsData.length > 0 && !selectedFolderTab) {

        //@ts-ignore
        setSelectedFolderTab(folderBoardsData[0].folder.id);
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
      setError("Failed to load your boards and folders");
      toast.error("Failed to load your boards");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const handleCreateBoard = async () => {
    if (!selectedFolder || !boardName.trim()) {
      toast.error("Please select a folder and enter a board name");
      return;
    }

    try {
      const response = await fetch("/api/boards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: boardName.trim(),
          folderId: selectedFolder,
          visibility: visibility.toUpperCase(),
        }),
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      toast.success("Board created successfully");
      setIsDialogOpen(false);
      setSelectedFolder("");
      setBoardName("");
      await fetchData();
    } catch (error) {
      console.error("Failed to create board:", error);
      toast.error("Failed to create board");
    }
  };

  const handleDeleteBoard = async () => {
    if (!selectedBoard) {
      toast.error("Please select a board to delete");
      return;
    }

    try {
      const response = await fetch("/api/boards", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ boardId: selectedBoard }),
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      toast.success("Board deleted successfully");
      setIsDeleteDialogOpen(false);
      setSelectedBoard("");
      await fetchData();
    } catch (error) {
      console.error("Failed to delete board:", error);
      toast.error("Failed to delete board");
    }
  };

  const handleEditBoard = async () => {
    if (!selectedBoard || !boardName.trim()) {
      toast.error("Please select a board and enter a new name");
      return;
    }

    try {
      const response = await fetch("/api/boards", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          boardId: selectedBoard,
          name: boardName.trim(),
          visibility: visibility.toUpperCase(),
        }),
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      toast.success("Board updated successfully");
      setIsEditDialogOpen(false);
      setBoardName("");
      setSelectedBoard("");
      await fetchData();
    } catch (error) {
      console.error("Failed to edit board:", error);
      toast.error("Failed to edit board");
    }
  };

  const handleEditFolder = async () => {
    if (!selectedFolder || !folderName.trim()) {
      toast.error("Please select a folder and enter a new name");
      return;
    }

    try {
      const response = await fetch("/api/folders", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          folderId: selectedFolder,
          name: folderName.trim()
        }),
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      toast.success("Folder updated successfully");
      setIsFolderSettingsDialogOpen(false);
      setFolderName("");
      setSelectedFolder("");
      await fetchData();
    } catch (error) {
      console.error("Failed to edit folder:", error);
      toast.error("Failed to edit folder");
    }
  };

  const handleDeleteFolder = async () => {
    if (!selectedFolder) {
      toast.error("Please select a folder to delete");
      return;
    }

    try {
      const response = await fetch("/api/folders", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ folderId: selectedFolder }),
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      toast.success("Folder and all its boards deleted successfully");
      setIsFolderSettingsDialogOpen(false);
      setIsDeleteFolderDialogOpen(false);
      setSelectedFolder("");
      
      // If the deleted folder was the selected tab, reset selection
      if (selectedFolderTab === selectedFolder) {
        setSelectedFolderTab(null);
      }
      
      await fetchData();
    } catch (error) {
      console.error("Failed to delete folder:", error);
      toast.error("Failed to delete folder");
    }
  };

  const handleCreateFolder = async () => {
    if (!folderName.trim()) {
      toast.error("Please enter a folder name");
      return;
    }

    setIsCreatingFolder(true);
    try {
      const response = await fetch("/api/folders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          name: folderName.trim(),
          userId: user?.id
        }),
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      toast.success("Folder created successfully");
      setIsCreateFolderDialogOpen(false);
      setFolderName("");
      await fetchData();
    } catch (error) {
      console.error("Failed to create folder:", error);
      toast.error("Failed to create folder");
    } finally {
      setIsCreatingFolder(false);
    }
  };

  const handleBoardClick = (board: Board) => {
    setSelectedBoard(board.id);
    setSelectedBoardData(board);
    setBoardName(board.name);
    setVisibility(board.visibility.toLowerCase());
  };

  const handleFolderClick = (folder: Folder) => {
    setSelectedFolder(folder.id);
    setFolderName(folder.name);
  };
  
  const randomColor = () => {
    const colors = [
      "from-blue-300 to-cyan-300",
      "from-green-300 to-emerald-300",
      "from-yellow-300 to-amber-300",
      "from-red-300 to-rose-300",
      "from-purple-300 to-violet-300",
      "from-pink-300 to-fuchsia-300",
      "from-indigo-300 to-blue-300",
      "from-teal-300 to-cyan-300",
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  };


  if (isLoading) {
    return (
      <div className="mx-auto min-h-screen w-[95%] px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4">
          <div className="w-full h-36 bg-gray-200 rounded-sm animate-pulse"></div>
          <div className="w-full h-36 bg-gray-200 rounded-sm animate-pulse"></div>
          <div className="w-full h-36 bg-gray-200 rounded-sm animate-pulse"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full">
      <div className="mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">My Boards</h1>
              <p className="mt-1 text-sm text-gray-500">
                Organize and manage your content collections
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={refreshData}
                      disabled={isRefreshing || isLoading}
                      className="h-10 w-10"
                    >
                      <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Refresh boards</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="flex items-center gap-2 bg-white hover:bg-gray-50"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Create New</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Create new</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setIsCreateFolderDialogOpen(true)}>
                    <FolderPlus className="mr-2 h-4 w-4" />
                    <span>New Folder</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => {
                      if (folders.length === 0) {
                        toast.error("Please create a folder first");
                        setIsCreateFolderDialogOpen(true);
                        return;
                      }
                      setIsDialogOpen(true);
                    }}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    <span>New Board</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              
              <div className="relative w-full md:w-64">
                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform text-gray-400" />
                <Input
                  placeholder="Search boards..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
                {search && (
                  <button
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    onClick={() => setSearch("")}
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Error state */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={refreshData} 
                className="ml-auto"
                disabled={isRefreshing}
              >
                <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
                Retry
              </Button>
            </Alert>
          )}

          {/* Folder tabs */}
          {!isLoading && !error && folders.length > 0 && (
            <div className="border-b">
              <Tabs 
                value={selectedFolderTab || "all"} 
                onValueChange={(value) => setSelectedFolderTab(value === "all" ? null : value)}
                className="w-full"
              >
                <div className="flex items-center justify-between">
                  <TabsList className="overflow-x-auto">
                    <TabsTrigger value="all" className="flex items-center gap-2">
                      All Boards
                      <Badge variant="outline" className="ml-1">
                        {mappedData.reduce((acc, item) => acc + item.boards.length, 0)}
                      </Badge>
                    </TabsTrigger>
                    {folders.map((folder) => {
                      const folderData = mappedData.find(item => item.folder.id === folder.id);
                      const boardCount = folderData?.boards.length || 0;
                      
                      return (
                        <TabsTrigger 
                          key={folder.id} 
                          value={folder.id}
                          className="flex items-center gap-2 min-w-max"
                        >
                          {folder.name}
                          <Badge variant="outline" className="ml-1">
                            {boardCount}
                          </Badge>
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>
                  
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsFolderSettingsDialogOpen(true)}
                      className="text-gray-500 hover:text-gray-900"
                    >
                      <Settings2 className="h-4 w-4" />
                      <span className="ml-2 hidden md:inline">Folder Settings</span>
                    </Button>
                  </div>
                </div>
              </Tabs>
            </div>
          )}

          {/* Empty state for no folders */}
          {!isLoading && !error && folders.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 rounded-full bg-gray-100 p-3">
                <FolderPlus className="h-6 w-6 text-gray-400" />
              </div>
              <h3 className="mb-2 text-lg font-medium text-gray-900">No folders found</h3>
              <p className="mb-4 text-sm text-gray-500 max-w-md">
                Create your first folder to start organizing your boards
              </p>
              <Button 
                onClick={() => setIsCreateFolderDialogOpen(true)}
                className="flex items-center gap-2"
              >
                <FolderPlus className="h-4 w-4" />
                <span>Create your first folder</span>
              </Button>
            </div>
          )}

          {/* Boards grid */}
          {!isLoading && !error && folders.length > 0 && (
            <div className="grid grid-cols-1 items-center justify-center gap-6 md:grid-cols-2 lg:grid-cols-3">
              {isLoading ? (
                // Show shimmer loading state
                Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                    <div className="aspect-video animate-pulse bg-gray-200"></div>
                    <div className="p-6">
                      <div className="mb-3 flex items-center justify-between">
                        <div className="h-6 w-3/4 animate-pulse rounded bg-gray-200"></div>
                      </div>
                      <div className="mt-4 flex items-center justify-between">
                        <div className="h-4 w-1/4 animate-pulse rounded bg-gray-200"></div>
                        <div className="h-8 w-24 animate-pulse rounded bg-gray-200"></div>
                      </div>
                    </div>
                  </div>
                ))
              ) : filteredBoards.length > 0 ? (
                // Show actual boards
                filteredBoards.map((board) => (
                  <Card 
                    key={board.id} 
                    className="overflow-hidden transition-all duration-200 hover:shadow-lg p-0"
                  >
                    <Link
                      href={`/my-boards/${board.id}`}
                      className="block"
                    >
                      <div className={`aspect-video bg-gradient-to-br from-violet-400 to-red-400`}></div>
                    </Link>
                    <CardContent className="p-6">
                      <div className="mb-3 flex items-center justify-between">
                        <Link href={`/my-boards/${board.id}`} className="hover:underline">
                          <h3 className="font-semibold text-gray-900">{board.name}</h3>
                        </Link>
                        <Badge variant={board.visibility === "PUBLIC" ? "default" : "secondary"}>
                          {board.visibility === "PUBLIC" ? "Public" : "Private"}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-500">
                        Created on {new Date(board.createdAt).toLocaleDateString()}
                      </p>
                    </CardContent>
                    <CardFooter className="flex items-center justify-between border-t bg-gray-50 p-4">
                      <Link href={`/my-boards/${board.id}`} className="text-sm text-violet-600 hover:underline font-semibold">
                        View Board &rarr;
                      </Link>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-gray-500"
                          onClick={(e) => {
                            e.preventDefault();
                            handleBoardClick(board);
                            setIsEditDialogOpen(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-gray-500"
                          onClick={(e) => {
                            e.preventDefault();
                            setSelectedBoard(board.id);
                            setIsDeleteDialogOpen(true);
                          }}
                        >
                          <Trash className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardFooter>
                  </Card>
                ))
              ) : (
                // Show empty state for no boards
                <div className="col-span-full flex flex-col items-center justify-center py-16 text-center">
                  <div className="mb-4 rounded-full bg-gray-100 p-3">
                    <Search className="h-6 w-6 text-gray-400" />
                  </div>
                  <h3 className="mb-2 text-lg font-medium text-gray-900">
                    {search ? 'No boards found matching your search' : 'No boards found'}
                  </h3>
                  <p className="mb-4 text-sm text-gray-500 max-w-md">
                    {search ? 'Try a different search term or clear your search' : 'Create your first board to start organizing your content'}
                  </p>
                  {search ? (
                    <Button 
                      variant="outline" 
                      onClick={() => setSearch('')}
                      className="flex items-center gap-2"
                    >
                      <X className="h-4 w-4" />
                      <span>Clear search</span>
                    </Button>
                  ) : (
                    <Button 
                      onClick={() => setIsDialogOpen(true)}
                      className="flex items-center gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Create your first board</span>
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Create Board Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Board</DialogTitle>
            <DialogDescription>Create a new board to organize your content</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label htmlFor="folder" className="text-sm font-medium">
                Select Folder
              </label>
              {folders.length > 0 ? (
                <Select
                  value={selectedFolder}
                  onValueChange={setSelectedFolder}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a folder" />
                  </SelectTrigger>
                  <SelectContent>
                    {folders.map((folder) => (
                      <SelectItem key={folder.id} value={folder.id}>
                        {folder.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm text-gray-500">
                  Please create a folder first!
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <label htmlFor="name" className="text-sm font-medium">
                Board Name
              </label>
              <Input
                id="name"
                value={boardName}
                onChange={(e) => setBoardName(e.target.value)}
                placeholder="Enter board name"
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="visibility" className="text-sm font-medium">
                Visibility
              </label>
              <Select value={visibility} onValueChange={setVisibility}>
                <SelectTrigger>
                  <SelectValue placeholder="Set Visibility" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="private">Private</SelectItem>
                  <SelectItem value="public">Public</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreateBoard}
              disabled={!selectedFolder || !boardName.trim()}
            >
              Create Board
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Board Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Board</DialogTitle>
            <DialogDescription>This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label htmlFor="board" className="text-sm font-medium">
                Select Board
              </label>
              {filteredBoards.length ? (
                <Select value={selectedBoard} onValueChange={setSelectedBoard}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a board" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredBoards.map((board) => (
                      <SelectItem key={board.id} value={board.id}>
                        {board.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm text-gray-500">
                  No boards available for deletion.
                </p>
              )}
            </div>
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Warning</AlertTitle>
              <AlertDescription>
                Deleting this board will permanently remove all of its content. This action cannot be undone.
              </AlertDescription>
            </Alert>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteBoard}
              disabled={!selectedBoard}
            >
              Delete Board
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Board Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Board</DialogTitle>
            <DialogDescription>Update your board's details</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label htmlFor="board" className="text-sm font-medium">
                Select Board
              </label>
              {filteredBoards.length ? (
                <Select 
                  value={selectedBoard} 
                  onValueChange={(value) => {
                    const board = filteredBoards.find(b => b.id === value);
                    if (board) {
                      handleBoardClick(board);
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a board" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredBoards.map((board) => (
                      <SelectItem key={board.id} value={board.id}>
                        {board.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm text-gray-500">
                  No boards available for editing.
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <label htmlFor="boardName" className="text-sm font-medium">
                Board Name
              </label>
              <Input
                id="boardName"
                value={boardName}
                onChange={(e) => setBoardName(e.target.value)}
                placeholder="Enter a New Board Name"
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="visibility" className="text-sm font-medium">
                Visibility
              </label>
              <Select value={visibility} onValueChange={setVisibility}>
                <SelectTrigger>
                  <SelectValue placeholder="Set Visibility" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="private">Private</SelectItem>
                  <SelectItem value="public">Public</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsEditDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleEditBoard}
              disabled={!selectedBoard || !boardName.trim()}
            >
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Folder Settings Dialog */}
      <Dialog open={isFolderSettingsDialogOpen} onOpenChange={setIsFolderSettingsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Folder Settings</DialogTitle>
            <DialogDescription>Manage your folders</DialogDescription>
            <DialogDescription className="text-red-500 text-xs">Warning: Deleting a folder will permanently delete all boards in that folder.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label htmlFor="folder" className="text-sm font-medium">
                Select Folder
              </label>
              {folders.length ? (
                <Select 
                  value={selectedFolder} 
                  onValueChange={(value) => {
                    setSelectedFolder(value);
                    const folder = folders.find(f => f.id === value);
                    if (folder) {
                      setFolderName(folder.name);
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a folder" />
                  </SelectTrigger>
                  <SelectContent>
                    {folders.map((folder) => (
                      <SelectItem key={folder.id} value={folder.id}>
                        {folder.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm text-gray-500">
                  No folders available for editing.
                </p>
              )}
            </div>
            {selectedFolder && (
              <div className="grid gap-2">
                <label htmlFor="folderName" className="text-sm font-medium">
                  Folder Name
                </label>
                <Input
                  id="folderName"
                  value={folderName}
                  onChange={(e) => setFolderName(e.target.value)}
                  placeholder="Enter a Folder Name"
                />
              </div>
            )}
            <div className="flex justify-between border-t pt-4">
              <Button 
                variant="outline" 
                onClick={() => setIsCreateFolderDialogOpen(true)}
                className="flex items-center gap-2"
              >
                <FolderPlus className="h-4 w-4" />
                <span>Create New Folder</span>
              </Button>
              {selectedFolder && (
                <Button 
                  variant="destructive" 
                  onClick={() => setIsDeleteFolderDialogOpen(true)}
                  disabled={!selectedFolder}
                  className="flex items-center gap-2"
                >
                  <Trash className="h-4 w-4" />
                  <span>Delete Folder</span>
                </Button>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsFolderSettingsDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleEditFolder}
              disabled={!selectedFolder || !folderName.trim()}
            >
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Folder Dialog */}
      <Dialog open={isCreateFolderDialogOpen} onOpenChange={setIsCreateFolderDialogOpen}>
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
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                placeholder="Enter folder name"
                disabled={isCreatingFolder}
              />
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsCreateFolderDialogOpen(false)}
              disabled={isCreatingFolder}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleCreateFolder}
              disabled={!folderName.trim() || isCreatingFolder}
            >
              {isCreatingFolder ? (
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

      {/* Delete Folder Confirmation Dialog */}
      <Dialog open={isDeleteFolderDialogOpen} onOpenChange={setIsDeleteFolderDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Folder</DialogTitle>
            <DialogDescription>
              This action cannot be undone. All boards in this folder will be permanently deleted.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Warning</AlertTitle>
              <AlertDescription>
                {(() => {
                  const folderData = mappedData.find(item => item.folder.id === selectedFolder);
                  const boardCount = folderData?.boards.length || 0;
                  return `This will permanently delete "${folderData?.folder.name}" and all ${boardCount} board${boardCount !== 1 ? 's' : ''} inside it.`;
                })()}
              </AlertDescription>
            </Alert>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeleteFolderDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteFolder}
            >
              Delete Folder and All Boards
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}