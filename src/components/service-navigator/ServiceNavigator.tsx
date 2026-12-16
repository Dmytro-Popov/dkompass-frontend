"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  Info,
  MousePointerClick,
  RotateCcw,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import i18n from "../../i18n";
import {
  fetchCatalogGraph,
  fetchServiceDetails,
  type ApiServiceDetails,
  type CatalogLang,
} from "../../api/catalogApi";
import {
  fetchUserProgress,
  ProgressApiError,
  saveNavigationSelection,
  setStepStatus,
  type StepFlow,
  type UserStepStatus,
} from "../../api/progressApi";
import { useAuth } from "../../auth/useAuth";
import { DesktopDetailsSidebar } from "./DesktopDetailsSidebar";
import { DesktopServiceTree } from "./DesktopServiceTree";
import { DesktopSidebar } from "./DesktopSidebar";
import { SiteHeader } from "../SiteHeader";
import { TranslationNotice } from "../TranslationNotice";
import { KompiHelper } from "./KompiHelper";
import { PanelResizeHandle } from "./PanelResizeHandle";
import { StatusLegend } from "./MapChrome";
import { MobileServiceTree } from "./MobileServiceTree";
import { ServiceDetailsOverlay } from "./ServiceDetailsOverlay";
import { ServiceSearch } from "./ServiceSearch";
import { getSearchWords } from "./searchText";
import {
  getServiceStatus,
  ICON_SIZE,
  ICON_STROKE,
} from "./servicePresentation";
import {
  buildServiceCategoriesFromGraph,
  mergeServiceDetails,
  type ServiceCategory,
  type ServiceNode,
  type ServiceStatus,
} from "./serviceData";
import {
  createServiceTreeLayout,
  getGroupPath,
  getVisibleNodes,
} from "./treeLayout";
import { useIsMobile } from "./useIsMobile";
import { fetchFlowList, type FlowSummary } from "../../api/flowApi";
import { FlowPanel } from "../flows/FlowPanel";
import { FlowsMenu } from "../flows/FlowsMenu";
import { HelpChatPanel } from "../flows/HelpChatPanel";

export interface ServiceNavigatorProps {
  className?: string;
}

const SELECTION_STORAGE_KEY = "dkompass.map.selection";

interface SavedSelection {
  categoryId: string | null;
  subcategoryId: string | null;
  groupPath: string[];
  nodeId: string | null;
}

// The map is an information page: the open branch is brought back only when the
// page itself was reloaded while on the map, not when the user comes back from
// another page (the flag is used once per page load).
function isReloadOnMap(): boolean {
  if (typeof window === "undefined") return false;
  if (!window.location.pathname.startsWith("/map")) return false;
  const [entry] = performance.getEntriesByType(
    "navigation",
  ) as PerformanceNavigationTiming[];
  return entry?.type === "reload";
}

let canRestoreSelection = isReloadOnMap();

function readSavedSelection(): SavedSelection | null {
  try {
    const raw = sessionStorage.getItem(SELECTION_STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<SavedSelection>;
    return {
      categoryId:
        typeof value.categoryId === "string" ? value.categoryId : null,
      subcategoryId:
        typeof value.subcategoryId === "string" ? value.subcategoryId : null,
      groupPath: Array.isArray(value.groupPath)
        ? value.groupPath.filter((id): id is string => typeof id === "string")
        : [],
      nodeId: typeof value.nodeId === "string" ? value.nodeId : null,
    };
  } catch {
    return null;
  }
}

const EMPTY_STEP_SET: ReadonlySet<string> = new Set();

function isWideDesktop(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(min-width: 1280px)").matches
  );
}

function findServiceLocation(
  categories: readonly ServiceCategory[],
  serviceId: string,
) {
  for (const category of categories) {
    for (const subcategory of category.subcategories) {
      const matchedNode = subcategory.nodes.find(
        (node) => node.kind === "service" && node.id === serviceId,
      );
      if (!matchedNode) continue;

      return {
        categoryId: category.id,
        subcategoryId: subcategory.id,
        groupPath: getGroupPath(subcategory.nodes, matchedNode.id),
        nodeId: matchedNode.id,
      };
    }
  }
  return null;
}

function buildSituationOverviewNodes(category: ServiceCategory): ServiceNode[] {
  const situationNode: ServiceNode = {
    id: category.id,
    kind: "situation",
    title: category.title,
    description: category.description,
    details: category.description,
    icon: category.icon,
    status: "pending",
  };

  const categoryNodes = category.subcategories.map((subcategory) => {
    const rootNode = subcategory.nodes.find(
      (node) => node.id === subcategory.id,
    );
    if (rootNode) {
      return { ...rootNode, parentId: category.id, kind: "category" as const };
    }

    return {
      id: subcategory.id,
      kind: "category" as const,
      title: subcategory.title,
      description: subcategory.description,
      details: subcategory.description,
      icon: subcategory.icon,
      status: "pending" as const,
      parentId: category.id,
    };
  });

  return [situationNode, ...categoryNodes];
}

export function ServiceNavigator({ className }: ServiceNavigatorProps) {
  const { t } = useTranslation();
  const { token, isAuthenticated, logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const serviceParam = searchParams.get("service");
  // useTranslation re-renders this component when the language changes.
  const lang = i18n.language as CatalogLang;
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [isLoadingGraph, setIsLoadingGraph] = useState(true);
  const [graphError, setGraphError] = useState<string | null>(null);
  const [graphReloadKey, setGraphReloadKey] = useState(0);
  const [graphNoticeState, setGraphNoticeState] = useState<{
    lang: CatalogLang;
    notice: "ai" | "missing" | null;
  } | null>(null);
  const graphNotice =
    graphNoticeState?.lang === lang ? graphNoticeState.notice : null;

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  );
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<
    string | null
  >(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [expandedGroupIds, setExpandedGroupIds] = useState<string[]>([]);
  const [progressState, setProgressState] = useState<{
    token: string;
    completedStepIds: ReadonlySet<string>;
    inProgressStepIds: ReadonlySet<string>;
  } | null>(null);

  const [detailsByMongoId, setDetailsByMongoId] = useState<
    Record<string, ApiServiceDetails>
  >({});
  const [detailsErrorState, setDetailsErrorState] = useState<{
    mongoId: string;
    message: string;
  } | null>(null);
  const [detailsRetryKey, setDetailsRetryKey] = useState(0);
  const [progressSaveError, setProgressSaveError] = useState<string | null>(
    null,
  );
  const [isSidebarPinned, setIsSidebarPinned] = useState(false);
  const [expandedSidebarCategoryIds, setExpandedSidebarCategoryIds] = useState<
    string[]
  >([]);
  const [isDetailsSidebarOpen, setIsDetailsSidebarOpen] = useState(false);
  // Width of the right panels, chosen by dragging; null = default.
  const [rightPanelWidth, setRightPanelWidth] = useState<number | null>(null);
  const [isMobileInfoOpen, setIsMobileInfoOpen] = useState(false);
  // Ready-made guides (flows) and what the right column shows on desktop.
  const [flows, setFlows] = useState<FlowSummary[]>([]);
  const [rightPanel, setRightPanel] = useState<"details" | "flow" | "help">(
    "details",
  );
  // A started guide stays mounted (hidden), so it remembers its current step.
  const [startedFlowKeys, setStartedFlowKeys] = useState<string[]>([]);
  // The guide shown on the right. It stays the same even when a step moves
  // the tree to another subcategory (the banner only shows for its own one).
  const [activeFlowKey, setActiveFlowKey] = useState<string | null>(null);
  const [isHelpStarted, setIsHelpStarted] = useState(false);
  // A question from the search box for the help chat (new id = new question).
  const [helpQuestion, setHelpQuestion] = useState<{
    id: number;
    text: string;
  } | null>(null);
  // Set when a service was opened from a guide: shows "back to the guide".
  const [returnToFlow, setReturnToFlow] = useState<{
    flowKey: string;
    nodeId: string;
  } | null>(null);
  // Words to mark in the card that was opened from search.
  const [searchHighlight, setSearchHighlight] = useState<{
    nodeId: string;
    words: string[];
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchFlowList(lang)
      .then((list) => {
        if (!cancelled) setFlows(list);
      })
      .catch(() => {
        // Guides are optional: without them the map works as before.
        if (!cancelled) setFlows([]);
      });
    return () => {
      cancelled = true;
    };
  }, [lang]);

  const isMobile = useIsMobile();
  const prefersReducedMotion = useReducedMotion();

  const tokenRef = useRef<string | null>(token);
  const logoutRef = useRef(logout);
  const isMobileRef = useRef(isMobile);
  const serviceParamRef = useRef(serviceParam);
  const hasRestoredSelectionRef = useRef(false);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  useEffect(() => {
    logoutRef.current = logout;
  }, [logout]);

  useEffect(() => {
    isMobileRef.current = isMobile;
  }, [isMobile]);

  useEffect(() => {
    serviceParamRef.current = serviceParam;
  }, [serviceParam]);

  const completedStepIds = useMemo(
    () =>
      token && progressState?.token === token
        ? progressState.completedStepIds
        : EMPTY_STEP_SET,
    [token, progressState],
  );

  const inProgressStepIds = useMemo(
    () =>
      token && progressState?.token === token
        ? progressState.inProgressStepIds
        : EMPTY_STEP_SET,
    [token, progressState],
  );

  useEffect(() => {
    if (!hasRestoredSelectionRef.current) return;
    try {
      const selection: SavedSelection = {
        categoryId: selectedCategoryId,
        subcategoryId: selectedSubcategoryId,
        groupPath: expandedGroupIds,
        nodeId: selectedNodeId,
      };
      sessionStorage.setItem(SELECTION_STORAGE_KEY, JSON.stringify(selection));
    } catch {
      // storage can be unavailable (private mode); the map still works
    }
  }, [
    selectedCategoryId,
    selectedSubcategoryId,
    expandedGroupIds,
    selectedNodeId,
  ]);

  useEffect(() => {
    const controller = new AbortController();

    fetchCatalogGraph(lang, controller.signal)
      .then((graph) => {
        const nextCategories = buildServiceCategoriesFromGraph(graph);
        setCategories(nextCategories);
        setGraphNoticeState({
          lang,
          notice: graph.translationMissing
            ? "missing"
            : graph.isAiTranslated
              ? "ai"
              : null,
        });

        const targetServiceId = serviceParamRef.current;
        // The link may carry a node id or a database id (from the help chat).
        const deepLinkedNodeId = targetServiceId
          ? (nextCategories
              .flatMap((category) => category.subcategories)
              .flatMap((subcategory) => subcategory.nodes)
              .find(
                (node) =>
                  node.id === targetServiceId ||
                  node.mongoId === targetServiceId,
              )?.id ?? targetServiceId)
          : null;
        const deepLinked = deepLinkedNodeId
          ? findServiceLocation(nextCategories, deepLinkedNodeId)
          : null;

        if (deepLinked) {
          setSelectedCategoryId(deepLinked.categoryId);
          setSelectedSubcategoryId(deepLinked.subcategoryId);
          setExpandedGroupIds(deepLinked.groupPath);
          setSelectedNodeId(deepLinked.nodeId);
          setExpandedSidebarCategoryIds((current) =>
            current.includes(deepLinked.categoryId)
              ? current
              : [...current, deepLinked.categoryId],
          );
          setIsMobileInfoOpen(false);
          if (!isMobileRef.current) {
            setIsDetailsSidebarOpen(true);
            // The left panel is part of the path to the service: open it too when there is room.
            setIsSidebarPinned(isWideDesktop());
          }
          serviceParamRef.current = null;
          setSearchParams(
            (currentParams) => {
              const nextParams = new URLSearchParams(currentParams);
              nextParams.delete("service");
              return nextParams;
            },
            { replace: true },
          );
        } else if (!hasRestoredSelectionRef.current) {
          // The page was reloaded on the map: bring back the branch the user had open.
          const saved = canRestoreSelection ? readSavedSelection() : null;
          const savedCategory = saved
            ? nextCategories.find(
                (category) => category.id === saved.categoryId,
              )
            : undefined;
          const savedSubcategory = savedCategory?.subcategories.find(
            (subcategory) => subcategory.id === saved?.subcategoryId,
          );

          if (saved && savedCategory && savedSubcategory) {
            setSelectedCategoryId(savedCategory.id);
            setSelectedSubcategoryId(savedSubcategory.id);
            setExpandedGroupIds(saved.groupPath);
            setSelectedNodeId(saved.nodeId);
            setExpandedSidebarCategoryIds((current) =>
              current.includes(savedCategory.id)
                ? current
                : [...current, savedCategory.id],
            );
          }
        }
        hasRestoredSelectionRef.current = true;
        canRestoreSelection = false;
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        const message =
          error instanceof Error
            ? error.message
            : i18n.t("map.errors.servicesLoadFailed");
        setGraphError(message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingGraph(false);
        }
      });

    return () => controller.abort();
  }, [graphReloadKey, lang, setSearchParams]);

  useEffect(() => {
    if (!token) {
      return;
    }

    const controller = new AbortController();

    fetchUserProgress(token, controller.signal)
      .then((progress) => {
        setProgressState({
          token,
          completedStepIds: new Set(progress.completedSteps),
          inProgressStepIds: new Set(progress.inProgressSteps),
        });
        setProgressSaveError(null);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        if (error instanceof ProgressApiError && error.status === 401) {
          logoutRef.current();
          setProgressSaveError(i18n.t("auth.errors.sessionExpired"));
        }
      });

    return () => controller.abort();
  }, [token]);

  const selectedCategory =
    categories.find((category) => category.id === selectedCategoryId) ?? null;
  const selectedSubcategory =
    selectedCategory?.subcategories.find(
      (sub) => sub.id === selectedSubcategoryId,
    ) ?? null;
  // A subcategory can have several guides.
  const flowsForSubcategory = selectedSubcategory
    ? flows.filter((flow) => flow.categoryKey === selectedSubcategory.id)
    : [];
  const situationOverviewNodes = useMemo(
    () =>
      selectedCategory ? buildSituationOverviewNodes(selectedCategory) : [],
    [selectedCategory],
  );
  const situationTreeLayout = useMemo(
    () =>
      situationOverviewNodes.length > 0
        ? createServiceTreeLayout(situationOverviewNodes)
        : null,
    [situationOverviewNodes],
  );
  const visibleNodes = useMemo(() => {
    if (!selectedSubcategory) return [];
    return getVisibleNodes(selectedSubcategory.nodes, expandedGroupIds);
  }, [selectedSubcategory, expandedGroupIds]);
  const treeLayout = useMemo(
    () =>
      visibleNodes.length > 0 ? createServiceTreeLayout(visibleNodes) : null,
    [visibleNodes],
  );
  const groupStats = useMemo(() => {
    const stats = new Map<
      string,
      { total: number; completed: number; inProgress: number }
    >();
    if (!selectedSubcategory) return stats;

    for (const node of selectedSubcategory.nodes) {
      if (node.kind === "group") {
        stats.set(node.id, { total: 0, completed: 0, inProgress: 0 });
      }
    }

    for (const node of selectedSubcategory.nodes) {
      if (node.kind !== "service") continue;
      const nodeStatus = getServiceStatus(
        node,
        completedStepIds,
        inProgressStepIds,
      );
      for (const groupId of getGroupPath(selectedSubcategory.nodes, node.id)) {
        const entry = stats.get(groupId);
        if (!entry) continue;
        entry.total += 1;
        if (nodeStatus === "completed") {
          entry.completed += 1;
        } else if (nodeStatus === "in_progress") {
          entry.inProgress += 1;
        }
      }
    }
    return stats;
  }, [selectedSubcategory, completedStepIds, inProgressStepIds]);
  const selectedNode =
    selectedSubcategory?.nodes.find((node) => node.id === selectedNodeId) ??
    null;
  const selectedStatus = selectedNode
    ? getServiceStatus(selectedNode, completedStepIds, inProgressStepIds)
    : null;
  const selectedServiceMongoId =
    selectedNode?.kind === "service" ? (selectedNode.mongoId ?? null) : null;

  const detailsCacheKey = selectedServiceMongoId
    ? `${lang}:${selectedServiceMongoId}`
    : null;

  useEffect(() => {
    if (
      !selectedServiceMongoId ||
      !detailsCacheKey ||
      detailsByMongoId[detailsCacheKey]
    ) {
      return;
    }

    const controller = new AbortController();

    fetchServiceDetails(selectedServiceMongoId, lang, controller.signal)
      .then((details) => {
        setDetailsErrorState((current) =>
          current?.mongoId === selectedServiceMongoId ? null : current,
        );
        setDetailsByMongoId((current) => ({
          ...current,
          [detailsCacheKey]: details,
        }));
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        const message =
          error instanceof Error
            ? error.message
            : i18n.t("map.errors.detailsLoadFailed");
        setDetailsErrorState({ mongoId: selectedServiceMongoId, message });
      });

    return () => controller.abort();
  }, [
    selectedServiceMongoId,
    detailsCacheKey,
    lang,
    detailsByMongoId,
    detailsRetryKey,
  ]);

  const detailsError =
    selectedServiceMongoId &&
    detailsErrorState?.mongoId === selectedServiceMongoId
      ? detailsErrorState.message
      : null;
  const isLoadingDetails = Boolean(
    detailsCacheKey && !detailsByMongoId[detailsCacheKey] && !detailsError,
  );

  const resolvedSelectedNode = useMemo(() => {
    if (!selectedNode) return null;
    if (selectedNode.kind !== "service" || !selectedNode.mongoId) {
      return selectedNode;
    }
    const cached = detailsByMongoId[`${lang}:${selectedNode.mongoId}`];
    return cached ? mergeServiceDetails(selectedNode, cached) : selectedNode;
  }, [selectedNode, detailsByMongoId, lang]);

  // Presentation-only tally for the status legend of the open pathway.
  const pathwayStatusCounts = useMemo(() => {
    const counts: Record<ServiceStatus, number> = {
      completed: 0,
      in_progress: 0,
      pending: 0,
      attention_required: 0,
    };
    for (const node of selectedSubcategory?.nodes ?? []) {
      if (node.kind === "service") {
        counts[getServiceStatus(node, completedStepIds, inProgressStepIds)] +=
          1;
      }
    }
    return counts;
  }, [selectedSubcategory, completedStepIds, inProgressStepIds]);

  useEffect(() => {
    if (!isMobile || !selectedNodeId) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedNodeId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedNodeId, isMobile]);

  useEffect(() => {
    if (isMobile || !isDetailsSidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsDetailsSidebarOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobile, isDetailsSidebarOpen]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(min-width: 1280px)");
    const onChange = (event: MediaQueryListEvent) => {
      if (!event.matches && isSidebarPinned && isDetailsSidebarOpen) {
        setIsSidebarPinned(false);
      }
    };
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [isSidebarPinned, isDetailsSidebarOpen]);

  const handleToggleLeftSidebar = () => {
    setIsSidebarPinned((pinned) => {
      const next = !pinned;
      if (next && !isWideDesktop()) {
        setIsDetailsSidebarOpen(false);
      }
      return next;
    });
  };

  const openDetailsSidebar = () => {
    setIsDetailsSidebarOpen(true);
    if (!isWideDesktop()) {
      setIsSidebarPinned(false);
    }
  };

  const handleToggleDetailsSidebar = () => {
    setIsDetailsSidebarOpen((open) => {
      const next = !open;
      if (next && !isWideDesktop()) {
        setIsSidebarPinned(false);
      }
      return next;
    });
  };

  const openSidebarAccordion = (categoryId: string) => {
    setExpandedSidebarCategoryIds((current) =>
      current.includes(categoryId) ? current : [...current, categoryId],
    );
  };

  const selectCategory = (categoryId: string) => {
    setRightPanel("details");
    setSelectedCategoryId(categoryId);
    setSelectedSubcategoryId(null);
    setExpandedGroupIds([]);
    setSelectedNodeId(null);
    setIsMobileInfoOpen(false);
    // Keep the category list visible, so the user can see other categories exist.
    setIsSidebarPinned(true);
    openSidebarAccordion(categoryId);
    // On a wide screen the right panel opens together with the choice.
    setIsDetailsSidebarOpen(isWideDesktop());
    if (isAuthenticated && token) {
      void saveNavigationSelection(token, categoryId, null).catch(
        (error: unknown) => {
          if (error instanceof ProgressApiError && error.status === 401) {
            logoutRef.current();
            setProgressSaveError(i18n.t("auth.errors.sessionExpired"));
          }
        },
      );
    }
  };

  const handleDesktopSelectCategory = (categoryId: string) => {
    const isAccordionOpen = expandedSidebarCategoryIds.includes(categoryId);

    if (isSidebarPinned && isAccordionOpen) {
      setExpandedSidebarCategoryIds((current) =>
        current.filter((id) => id !== categoryId),
      );
      if (categoryId === selectedCategoryId && selectedSubcategoryId !== null) {
        setRightPanel("details");
        setSelectedSubcategoryId(null);
        setExpandedGroupIds([]);
        setSelectedNodeId(null);
        setIsMobileInfoOpen(false);
        if (!isWideDesktop()) {
          setIsDetailsSidebarOpen(false);
        }
        if (isAuthenticated && token) {
          void saveNavigationSelection(token, categoryId, null).catch(
            (error: unknown) => {
              if (error instanceof ProgressApiError && error.status === 401) {
                logoutRef.current();
                setProgressSaveError(i18n.t("auth.errors.sessionExpired"));
              }
            },
          );
        }
      }
      return;
    }

    openSidebarAccordion(categoryId);

    if (categoryId === selectedCategoryId) {
      setIsSidebarPinned(true);
      if (!isWideDesktop()) {
        setIsDetailsSidebarOpen(false);
      }
      return;
    }

    selectCategory(categoryId);
  };

  const selectSubcategory = (subcategoryId: string, categoryId?: string) => {
    setRightPanel("details");
    const nextCategoryId = categoryId ?? selectedCategoryId;
    if (nextCategoryId && nextCategoryId !== selectedCategoryId) {
      setSelectedCategoryId(nextCategoryId);
    }
    if (nextCategoryId) {
      openSidebarAccordion(nextCategoryId);
    }
    setSelectedSubcategoryId(subcategoryId);
    setExpandedGroupIds([]);
    setSelectedNodeId(null);
    setIsMobileInfoOpen(false);
    if (isWideDesktop()) setIsDetailsSidebarOpen(true);
    if (isAuthenticated && token) {
      void saveNavigationSelection(token, nextCategoryId, subcategoryId).catch(
        (error: unknown) => {
          if (error instanceof ProgressApiError && error.status === 401) {
            logoutRef.current();
            setProgressSaveError(i18n.t("auth.errors.sessionExpired"));
          }
        },
      );
    }
  };

  const selectHome = () => {
    setRightPanel("details");
    setSelectedCategoryId(null);
    setSelectedSubcategoryId(null);
    setExpandedGroupIds([]);
    setSelectedNodeId(null);
    setExpandedSidebarCategoryIds([]);
    // Nothing is selected on the home view, so the right panel stays closed.
    setIsDetailsSidebarOpen(false);
    setIsMobileInfoOpen(false);
  };

  const isHomeView = selectedCategoryId === null;
  // The details panel is expanded, or a guide (flow) is open. The chat is not "open" here.
  const isRightPanelOpen =
    rightPanel === "flow" || (rightPanel === "details" && isDetailsSidebarOpen);
  // Marks are shown only while the card opened from search is still selected.
  const highlightWords =
    searchHighlight && searchHighlight.nodeId === resolvedSelectedNode?.id
      ? searchHighlight.words
      : undefined;

  const handleSelectNode = (nodeId: string) => {
    if (!selectedSubcategory && selectedCategory) {
      const overviewSubcategory = selectedCategory.subcategories.find(
        (subcategory) => subcategory.id === nodeId,
      );
      if (overviewSubcategory) {
        selectSubcategory(overviewSubcategory.id);
      }
      return;
    }

    const node = selectedSubcategory?.nodes.find((item) => item.id === nodeId);
    if (node?.kind === "group") {
      const path = getGroupPath(selectedSubcategory?.nodes ?? [], nodeId);

      setExpandedGroupIds((current) =>
        current.includes(nodeId) ? path.slice(0, -1) : path,
      );
      setSelectedNodeId(null);
      return;
    }
    setSelectedNodeId(nodeId);
    setRightPanel("details");
    if (!isMobile) {
      openDetailsSidebar();
    }
  };

  // A step of a guide points to a service by its _id.
  const findNodeByMongoId = (mongoId: string) =>
    categories
      .flatMap((category) => category.subcategories)
      .flatMap((subcategory) => subcategory.nodes)
      .find((node) => node.mongoId === mongoId);

  const resolveFlowService = (mongoId: string) => {
    const node = findNodeByMongoId(mongoId);
    return node
      ? {
          nodeId: node.id,
          title: node.title,
          status: getServiceStatus(node, completedStepIds, inProgressStepIds),
        }
      : null;
  };

  const takeFlowServiceToWork = (mongoId: string) => {
    const node = findNodeByMongoId(mongoId);
    if (node) changeStepStatus(node, "in_progress");
  };

  // Takes every service of a guide into work. The requests go one after
  // another, so the last answer of the server holds the whole chain.
  const takeFlowServicesToWork = async (mongoIds: string[], flowKey: string) => {
    if (!isAuthenticated || !token) return;
    // Each service remembers its place in the route (step 1 of 4, ...).
    const entries = mongoIds
      .map((mongoId, index) => ({
        node: findNodeByMongoId(mongoId),
        flow: { key: flowKey, order: index + 1, total: mongoIds.length },
      }))
      .filter(
        (entry): entry is { node: ServiceNode; flow: StepFlow } =>
          Boolean(entry.node),
      )
      .map((entry) => {
        const status = getServiceStatus(
          entry.node,
          completedStepIds,
          inProgressStepIds,
        );
        // A card that is already in the cabinet keeps its status; it only joins the scenario.
        return {
          ...entry,
          isNew: status !== "in_progress" && status !== "completed",
          status: status === "completed" ? ("completed" as const) : ("in_progress" as const),
        };
      });
    const nodes = entries.filter((entry) => entry.isNew).map((entry) => entry.node);
    if (entries.length === 0) return;

    const prevCompleted = new Set(completedStepIds);
    const prevInProgress = new Set(inProgressStepIds);
    setProgressSaveError(null);
    setProgressState((current) => {
      const nextInProgress = new Set(
        current?.token === token ? current.inProgressStepIds : EMPTY_STEP_SET,
      );
      for (const node of nodes) nextInProgress.add(node.id);
      return {
        token,
        completedStepIds:
          current?.token === token ? current.completedStepIds : EMPTY_STEP_SET,
        inProgressStepIds: nextInProgress,
      };
    });

    try {
      let updated: Awaited<ReturnType<typeof setStepStatus>> | null = null;
      for (const { node, flow, status } of entries) {
        updated = await setStepStatus(token, node.id, status, flow);
      }
      if (updated && tokenRef.current === token) {
        setProgressState({
          token,
          completedStepIds: new Set(updated.completedSteps),
          inProgressStepIds: new Set(updated.inProgressSteps),
        });
      }
    } catch (error: unknown) {
      setProgressState((current) =>
        current?.token !== token
          ? current
          : {
              token,
              completedStepIds: prevCompleted,
              inProgressStepIds: prevInProgress,
            },
      );
      if (error instanceof ProgressApiError && error.status === 401) {
        logoutRef.current();
        setProgressSaveError(i18n.t("auth.errors.sessionExpired"));
        return;
      }
      setProgressSaveError(i18n.t("map.errors.progressSaveFailed"));
    }
  };

  // The tree follows the guide: show the service of the current step
  // without leaving the guide panel.
  const focusFlowService = (mongoId: string | null) => {
    const node = mongoId ? findNodeByMongoId(mongoId) : undefined;
    const location = node ? findServiceLocation(categories, node.id) : null;
    if (!location) {
      setSelectedNodeId(null);
      return;
    }
    setSelectedCategoryId(location.categoryId);
    setSelectedSubcategoryId(location.subcategoryId);
    setExpandedGroupIds(location.groupPath);
    setSelectedNodeId(location.nodeId);
    openSidebarAccordion(location.categoryId);
  };

  const openFlowService = (mongoId: string, flowKey: string) => {
    const node = findNodeByMongoId(mongoId);
    const location = node ? findServiceLocation(categories, node.id) : null;
    if (!location) return;
    setSelectedCategoryId(location.categoryId);
    setSelectedSubcategoryId(location.subcategoryId);
    setExpandedGroupIds(location.groupPath);
    setSelectedNodeId(location.nodeId);
    openSidebarAccordion(location.categoryId);
    setReturnToFlow({ flowKey, nodeId: location.nodeId });
    setRightPanel("details");
    openDetailsSidebar();
  };

  const openFlow = (flowKey: string) => {
    setStartedFlowKeys((keys) =>
      keys.includes(flowKey) ? keys : [...keys, flowKey],
    );
    setActiveFlowKey(flowKey);
    setRightPanel("flow");
  };

  // A link like /map?flow=<key> (from the help chat on the profile page).
  const flowParam = searchParams.get("flow");
  useEffect(() => {
    if (!flowParam) return;
    openFlow(flowParam);
    setSearchParams(
      (currentParams) => {
        const nextParams = new URLSearchParams(currentParams);
        nextParams.delete("flow");
        return nextParams;
      },
      { replace: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flowParam]);

  const openHelp = () => {
    setIsHelpStarted(true);
    setRightPanel("help");
  };

  const askKompi = (text: string) => {
    setHelpQuestion((current) => ({ id: (current?.id ?? 0) + 1, text }));
    openHelp();
  };

  // Opens a service found via search: same steps as the ?service= deep link.
  const handleSearchSelect = (serviceId: string, query: string) => {
    const location = findServiceLocation(categories, serviceId);
    if (!location) return;
    setSelectedCategoryId(location.categoryId);
    setSelectedSubcategoryId(location.subcategoryId);
    setExpandedGroupIds(location.groupPath);
    setSelectedNodeId(location.nodeId);
    setRightPanel("details");
    openSidebarAccordion(location.categoryId);
    setSearchHighlight({
      nodeId: location.nodeId,
      words: getSearchWords(query),
    });
    setIsMobileInfoOpen(false);
    if (!isMobile) {
      openDetailsSidebar();
    }
  };

  const changeStepStatus = (node: ServiceNode, nextStatus: UserStepStatus) => {
    if (!isAuthenticated || !token) return;

    const prevCompleted = new Set(completedStepIds);
    const prevInProgress = new Set(inProgressStepIds);

    setProgressSaveError(null);
    setProgressState((current) => {
      const baseCompleted =
        current?.token === token ? current.completedStepIds : EMPTY_STEP_SET;
      const baseInProgress =
        current?.token === token ? current.inProgressStepIds : EMPTY_STEP_SET;
      const nextCompleted = new Set(baseCompleted);
      const nextInProgress = new Set(baseInProgress);
      nextCompleted.delete(node.id);
      nextInProgress.delete(node.id);
      if (nextStatus === "completed") nextCompleted.add(node.id);
      else if (nextStatus === "in_progress") nextInProgress.add(node.id);
      return {
        token,
        completedStepIds: nextCompleted,
        inProgressStepIds: nextInProgress,
      };
    });

    void setStepStatus(token, node.id, nextStatus)
      .then((updated) => {
        if (tokenRef.current !== token) return;
        setProgressState({
          token,
          completedStepIds: new Set(updated.completedSteps),
          inProgressStepIds: new Set(updated.inProgressSteps),
        });
      })
      .catch((error: unknown) => {
        setProgressState((current) => {
          if (current?.token !== token) return current;
          return {
            token,
            completedStepIds: prevCompleted,
            inProgressStepIds: prevInProgress,
          };
        });
        if (error instanceof ProgressApiError && error.status === 401) {
          logoutRef.current();
          setProgressSaveError(i18n.t("auth.errors.sessionExpired"));
          return;
        }
        setProgressSaveError(i18n.t("map.errors.progressSaveFailed"));
      });
  };

  const subcategoryCompleteCount = (nodes: readonly ServiceNode[]) =>
    nodes.filter(
      (node) =>
        node.kind === "service" &&
        getServiceStatus(node, completedStepIds, inProgressStepIds) ===
          "completed",
    ).length;

  const categoryCompleteCount = (categoryId: string) => {
    const category = categories.find((item) => item.id === categoryId);
    return (
      category?.subcategories.reduce(
        (sum, sub) => sum + subcategoryCompleteCount(sub.nodes),
        0,
      ) ?? 0
    );
  };

  const sectionMotion = {
    initial: prefersReducedMotion ? (false as const) : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    exit: prefersReducedMotion ? undefined : { opacity: 0, y: -8 },
    transition: {
      duration: prefersReducedMotion ? 0 : 0.24,
      ease: "easeOut" as const,
    },
  };

  return (
    <div
      className={`relative isolate flex min-h-screen flex-col overflow-x-clip md:h-dvh md:min-h-0 bg-background-soft text-foreground ${className ?? ""}`}
    >
      {/* ───────────── Top bar ───────────── */}
      <SiteHeader active="map">
        {categories.length > 0 && (
          <div className="px-4 pb-2 sm:px-6 lg:hidden">
            <ServiceSearch
              categories={categories}
              onSelect={handleSearchSelect}
            />
          </div>
        )}
      </SiteHeader>

      <TranslationNotice notice={graphNotice} lang={lang} />

      <main className="flex min-h-0 flex-1 flex-col md:overflow-y-auto">

      {progressSaveError && (
        <div
          role="alert"
          className="border-b border-teal-ink/15 bg-amber-soft/50 px-4 py-2.5 sm:px-6 lg:px-8"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-xs font-semibold text-emerald-ink sm:text-sm">
              <AlertTriangle
                size={ICON_SIZE.sm}
                {...ICON_STROKE}
                aria-hidden="true"
                className="shrink-0 text-teal-ink"
              />
              <span>{progressSaveError}</span>
            </p>
            <button
              type="button"
              onClick={() => setProgressSaveError(null)}
              aria-label={t("map.navigator.closeError")}
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-teal-ink/15 bg-surface text-teal-ink transition-colors duration-150 hover:bg-background-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
            >
              <X size={ICON_SIZE.sm} {...ICON_STROKE} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {isLoadingGraph ? (
        <section
          aria-live="polite"
          aria-busy="true"
          className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8"
        >
          <div className="rounded-3xl border border-teal-ink/15 bg-surface p-6 shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_4%,transparent),0_12px_32px_-12px_color-mix(in_srgb,var(--shadow-ink)_8%,transparent)] sm:p-8">
            <p className="text-xs font-semibold tracking-[0.04em] text-teal-ink/75">
              {t("map.navigator.loadingLabel")}
            </p>
            <h1 className="mt-1.5 text-2xl font-bold leading-tight tracking-[-0.02em] text-emerald-ink sm:text-3xl">
              {t("map.navigator.loadingTitle")}
            </h1>
            <p className="mt-2 text-sm font-normal text-foreground/70">
              {t("map.navigator.loadingText")}
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-28 animate-pulse rounded-2xl border border-teal-ink/10 bg-background-soft"
                />
              ))}
            </div>
          </div>
        </section>
      ) : graphError ? (
        <section
          role="alert"
          className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8"
        >
          <div className="rounded-3xl border border-teal-ink/15 bg-surface p-6 shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_4%,transparent),0_12px_32px_-12px_color-mix(in_srgb,var(--shadow-ink)_8%,transparent)] sm:p-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-ink/15 bg-amber-soft/50 px-3 py-1 text-xs font-semibold text-emerald-ink">
              <AlertTriangle size={14} {...ICON_STROKE} aria-hidden="true" />
              {t("map.navigator.connectionError")}
            </span>
            <h1 className="mt-4 text-2xl font-bold leading-tight tracking-[-0.02em] text-emerald-ink">
              {t("map.navigator.mapLoadError")}
            </h1>
            <p className="mt-2 text-sm font-normal leading-relaxed text-foreground/75">
              {graphError}
            </p>
            <button
              type="button"
              onClick={() => {
                setGraphError(null);
                setIsLoadingGraph(true);
                setGraphReloadKey((key) => key + 1);
              }}
              className="mt-6 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-teal-ink/20 bg-background/30 px-5 py-2.5 text-sm font-semibold text-emerald-ink transition-colors duration-150 hover:bg-background/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
            >
              <RotateCcw
                size={ICON_SIZE.sm}
                {...ICON_STROKE}
                aria-hidden="true"
              />
              {t("map.navigator.retry")}
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* ───────────── Desktop: full-bleed split workspace ───────────── */}
          <div className="hidden min-h-0 w-full flex-1 flex-col md:flex md:px-6 md:py-6 lg:px-8">
            <div className="flex min-h-0 w-full flex-1 items-stretch gap-6 lg:gap-8">
              <DesktopSidebar
                categories={categories}
                selectedCategoryId={selectedCategoryId}
                selectedSubcategoryId={selectedSubcategoryId}
                expandedCategoryIds={expandedSidebarCategoryIds}
                isHomeActive={isHomeView}
                isPinned={isSidebarPinned}
                onTogglePin={handleToggleLeftSidebar}
                onSelectHome={selectHome}
                onSelectCategory={handleDesktopSelectCategory}
                onSelectSubcategory={selectSubcategory}
                getCategoryCompleteCount={categoryCompleteCount}
                onOpenHelp={() => {
                  // Show the left panel too, so it is clear that something happened.
                  setIsSidebarPinned(true);
                  if (!isWideDesktop()) setIsDetailsSidebarOpen(false);
                  openHelp();
                }}
              />

              <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
                {categories.length > 0 && (
                  <div
                    className={`absolute right-0 z-[36] hidden w-72 lg:block xl:w-80 ${
                      // Sit level with the description; no description = top.
                      isHomeView ||
                      (selectedSubcategory
                        ? selectedSubcategory.description
                        : selectedCategory?.description)
                        ? "top-12"
                        : "top-0"
                    }`}
                  >
                    <ServiceSearch
                      categories={categories}
                      onSelect={handleSearchSelect}
                      onAskKompi={askKompi}
                    />
                  </div>
                )}
                <section
                  className="flex min-h-0 min-w-0 flex-1 flex-col"
                  aria-labelledby={
                    selectedSubcategory && treeLayout
                      ? "desktop-pathway-heading"
                      : selectedCategory && situationTreeLayout
                        ? "desktop-situation-heading"
                        : undefined
                  }
                >
                  {selectedSubcategory && treeLayout && (
                    <div className="mb-5 min-w-0">
                      {/* Breadcrumbs are temporarily disabled until their navigation is functional. */}
                      <h1
                        id="desktop-pathway-heading"
                        className="mt-1.5 lg:pr-80 xl:pr-96 text-[clamp(1.5rem,2.1vw,2rem)] font-bold leading-tight tracking-tight text-emerald-ink text-balance"
                      >
                        {selectedSubcategory.title}
                      </h1>
                      <p className="mt-2 max-w-2xl text-sm font-normal leading-relaxed text-foreground/65 lg:mr-80 xl:mr-96">
                        {selectedSubcategory.description}
                      </p>
                    </div>
                  )}

                  {isHomeView && (
                    <div className="mb-5 min-w-0 max-w-3xl">
                      <h1
                        id="life-situations-heading"
                        className="text-[clamp(1.5rem,2.1vw,2rem)] font-bold leading-tight tracking-tight text-emerald-ink text-balance"
                      >
                        {t("map.sidebar.heading")}
                      </h1>
                      <p className="mt-2 max-w-[66ch] text-sm font-normal leading-relaxed text-foreground/65 lg:mr-80 xl:mr-96">
                        {t("map.sidebar.intro")}
                      </p>
                    </div>
                  )}

                  {!selectedSubcategory &&
                    selectedCategory &&
                    situationTreeLayout && (
                      <div className="mb-5 min-w-0">
                        <h1
                          id="desktop-situation-heading"
                          className="lg:pr-80 xl:pr-96 text-[clamp(1.5rem,2.1vw,2rem)] font-bold leading-tight tracking-tight text-emerald-ink text-balance"
                        >
                          {selectedCategory.title}
                        </h1>
                        {selectedCategory.description && (
                          <p className="mt-2 max-w-2xl text-sm font-normal leading-relaxed text-foreground/65 lg:mr-80 xl:mr-96">
                            {selectedCategory.description}
                          </p>
                        )}
                      </div>
                    )}

                  <div className="relative flex min-h-0 w-full flex-1 items-stretch gap-6 lg:gap-8">
                    {/* Panel collapsed: Kompi under it, looks left. Chat open: hidden. */}
                    {rightPanel === "details" && !isDetailsSidebarOpen && (
                      <KompiHelper
                        isPanelOpen={false}
                        placement="rail"
                        onOpen={openHelp}
                      />
                    )}
                    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
                      {/* Panel open: Kompi on the tree field, looks right. */}
                      {isRightPanelOpen && (
                        <KompiHelper
                          isPanelOpen
                          placement="field"
                          onOpen={openHelp}
                        />
                      )}
                      {selectedSubcategory && treeLayout ? (
                        <div className="flex min-h-0 flex-1 flex-col">
                          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-teal-ink/15 bg-surface shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_4%,transparent),0_12px_32px_-12px_color-mix(in_srgb,var(--shadow-ink)_8%,transparent)]">
                            <DesktopServiceTree
                              category={selectedSubcategory}
                              layout={treeLayout}
                              completedStepIds={completedStepIds}
                              inProgressStepIds={inProgressStepIds}
                              selectedNodeId={selectedNodeId}
                              expandedGroupIds={expandedGroupIds}
                              groupStats={groupStats}
                              onSelectNode={handleSelectNode}
                              topLeft={
                                <FlowsMenu
                                  flows={flowsForSubcategory}
                                  startedFlowKeys={startedFlowKeys}
                                  openFlowKey={
                                    rightPanel === "flow" ? activeFlowKey : null
                                  }
                                  onOpenFlow={openFlow}
                                />
                              }
                            />
                            <TreeHint />
                          </div>

                        </div>
                      ) : selectedCategory && situationTreeLayout ? (
                        <div className="flex min-h-0 flex-1 flex-col">
                          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-teal-ink/15 bg-surface shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_4%,transparent),0_12px_32px_-12px_color-mix(in_srgb,var(--shadow-ink)_8%,transparent)]">
                            <DesktopServiceTree
                              category={selectedCategory}
                              layout={situationTreeLayout}
                              completedStepIds={completedStepIds}
                              inProgressStepIds={inProgressStepIds}
                              selectedNodeId={selectedCategory.id}
                              onSelectNode={handleSelectNode}
                            />
                            <TreeHint />
                          </div>
                        </div>
                      ) : isHomeView ? (
                        <LandingPage
                          categories={categories}
                          onSelectCategory={selectCategory}
                        />
                      ) : selectedCategory ? (
                        <EmptyCategory title={selectedCategory.title} />
                      ) : null}
                    </div>

                    {startedFlowKeys.map((flowKey) => (
                      <div
                        key={flowKey}
                        className={
                          rightPanel === "flow" && activeFlowKey === flowKey
                            ? "relative w-[22rem] shrink-0 self-stretch lg:w-[26rem]"
                            : "hidden"
                        }
                        style={
                          rightPanelWidth ? { width: rightPanelWidth } : undefined
                        }
                      >
                        {rightPanel === "flow" && activeFlowKey === flowKey && (
                          <PanelResizeHandle
                            width={rightPanelWidth}
                            onWidthChange={setRightPanelWidth}
                          />
                        )}
                        <FlowPanel
                          flowKey={flowKey}
                          lang={lang}
                          onClose={() => setRightPanel("details")}
                          isActive={
                            rightPanel === "flow" && activeFlowKey === flowKey
                          }
                          onFocusService={focusFlowService}
                          onTakeToWork={takeFlowServiceToWork}
                          onTakeAllToWork={(ids) => takeFlowServicesToWork(ids, flowKey)}
                          isAuthenticated={isAuthenticated}
                          resolveService={resolveFlowService}
                          onOpenService={(mongoId) =>
                            openFlowService(mongoId, flowKey)
                          }
                        />
                      </div>
                    ))}

                    {isHelpStarted && (
                      <div
                        className={
                          rightPanel === "help"
                            ? "relative w-[22rem] shrink-0 self-stretch lg:w-[26rem]"
                            : "hidden"
                        }
                        style={
                          rightPanelWidth ? { width: rightPanelWidth } : undefined
                        }
                      >
                        {rightPanel === "help" && (
                          <PanelResizeHandle
                            width={rightPanelWidth}
                            onWidthChange={setRightPanelWidth}
                          />
                        )}
                        {/* Same height as the tree field next to it. */}
                        <div className="absolute inset-0 flex flex-col">
                        <HelpChatPanel
                          onClose={() => setRightPanel("details")}
                          initialQuestion={helpQuestion}
                          onOpenFlow={openFlow}
                          onOpenService={(mongoId) => {
                            // The help chat gives a database id; the tree uses node ids.
                            const node = findNodeByMongoId(mongoId);
                            if (node) handleSearchSelect(node.id, "");
                          }}
                        />
                        </div>
                      </div>
                    )}

                    <div
                      className={
                        rightPanel === "details" ? "contents" : "hidden"
                      }
                    >
                      <DesktopDetailsSidebar
                        backAction={
                          returnToFlow &&
                          rightPanel === "details" &&
                          resolvedSelectedNode?.id === returnToFlow.nodeId
                            ? {
                                label: t("flows.panel.backToGuide"),
                                onClick: () => {
                                  setRightPanel("flow");
                                  setReturnToFlow(null);
                                },
                              }
                            : undefined
                        }
                        highlightWords={highlightWords}
                        category={selectedCategory}
                        subcategory={selectedSubcategory}
                        pathwayStatusCounts={pathwayStatusCounts}
                        subcategoryCompletedCount={
                          selectedSubcategory
                            ? subcategoryCompleteCount(
                                selectedSubcategory.nodes,
                              )
                            : 0
                        }
                        node={resolvedSelectedNode}
                        status={selectedStatus}
                        isLoadingDetails={isLoadingDetails}
                        detailsError={detailsError}
                        isExpanded={isDetailsSidebarOpen}
                        isAuthenticated={isAuthenticated}
                        onToggleExpanded={handleToggleDetailsSidebar}
                        onExpand={openDetailsSidebar}
                        onRetryDetails={() => {
                          setDetailsErrorState(null);
                          setDetailsRetryKey((key) => key + 1);
                        }}
                        onChangeStepStatus={changeStepStatus}
                        customWidth={rightPanelWidth}
                        onCustomWidthChange={setRightPanelWidth}
                      />
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </div>

          {/* ───────────── Mobile: compact tree-first ───────────── */}
          <div className="px-4 pb-8 md:hidden">
            <h1 className="sr-only">{t("map.navigator.srMapTitle")}</h1>

            <section
              className="pt-3"
              aria-label={t("map.navigator.exploreByCategory")}
            >
              <ul className="grid grid-cols-5 gap-1.5">
                {categories.map((category, index) => {
                  const Icon = category.icon;
                  const active = selectedCategoryId === category.id;
                  const hasServices = category.serviceCount > 0;
                  return (
                    <li key={category.id} className="min-w-0">
                      <button
                        type="button"
                        onClick={() => selectCategory(category.id)}
                        aria-pressed={active}
                        className="group flex w-full cursor-pointer flex-col items-center gap-1.5 rounded-xl pb-0.5 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
                      >
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-all duration-150 active:scale-95 ${
                            active
                              ? "border-teal-ink/30 bg-background/30 text-teal-ink shadow-[0_2px_8px_color-mix(in_srgb,var(--teal-ink)_16%,transparent)]"
                              : hasServices
                                ? "border-teal-ink/15 bg-surface text-foreground/80 shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_4%,transparent)] group-hover:border-teal-ink/30 group-hover:bg-background-soft"
                                : "border-teal-ink/10 bg-surface/60 text-foreground/40"
                          }`}
                        >
                          <Icon
                            size={ICON_SIZE.md}
                            {...ICON_STROKE}
                            aria-hidden="true"
                          />
                        </span>
                        <span
                          lang="de"
                          className={`w-full hyphens-auto wrap-break-word text-[10.5px] leading-tight ${
                            active
                              ? "font-semibold text-emerald-ink"
                              : hasServices
                                ? "font-medium text-foreground/75"
                                : "font-medium text-foreground/45"
                          }`}
                        >
                          {category.title}
                        </span>
                        <span className="sr-only">
                          {t("map.navigator.categoryPosition", {
                            index: index + 1,
                            total: categories.length,
                          })}
                          {hasServices ? "" : t("map.navigator.comingSoonSr")}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            {isHomeView && (
              <LandingPage
                categories={categories}
                onSelectCategory={selectCategory}
              />
            )}

            <AnimatePresence initial={false} mode="wait">
              {selectedCategory && (
                <motion.section
                  key={selectedCategory.id}
                  {...sectionMotion}
                  className="flex flex-col"
                  aria-label={selectedCategory.title}
                >
                  {selectedCategory.subcategories.length > 0 ? (
                    <>
                      <div className="-mx-4 mt-3 overflow-x-auto px-4 pb-1 scrollbar-none [&::-webkit-scrollbar]:hidden">
                        <ul
                          aria-label={t("map.navigator.areasAria", {
                            title: selectedCategory.title,
                          })}
                          className="flex w-max snap-x snap-proximity items-center gap-2"
                        >
                          {selectedCategory.subcategories.map((subcategory) => {
                            const SubIcon = subcategory.icon;
                            const activeSub =
                              selectedSubcategoryId === subcategory.id;
                            const completedCount = subcategoryCompleteCount(
                              subcategory.nodes,
                            );
                            const isCompleted =
                              subcategory.serviceCount > 0 &&
                              completedCount === subcategory.serviceCount;

                            return (
                              <li key={subcategory.id} className="snap-start">
                                <button
                                  type="button"
                                  onClick={() =>
                                    selectSubcategory(subcategory.id)
                                  }
                                  aria-pressed={activeSub}
                                  className={`inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
                                    activeSub
                                      ? "border-teal-ink/35 bg-background/30 font-semibold text-emerald-ink shadow-[0_2px_8px_color-mix(in_srgb,var(--teal-ink)_14%,transparent)]"
                                      : "border-teal-ink/15 bg-surface font-medium text-foreground/75 shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_4%,transparent)] hover:border-teal-ink/30"
                                  }`}
                                >
                                  {isCompleted ? (
                                    <Check
                                      size={12}
                                      strokeWidth={2.5}
                                      aria-hidden="true"
                                      className="shrink-0 text-teal-ink"
                                    />
                                  ) : (
                                    <SubIcon
                                      size={14}
                                      {...ICON_STROKE}
                                      aria-hidden="true"
                                      className={
                                        activeSub
                                          ? "shrink-0 text-teal-ink"
                                          : "shrink-0 text-foreground/55"
                                      }
                                    />
                                  )}
                                  <span>{subcategory.title}</span>
                                  <span
                                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-medium leading-none tabular-nums ${
                                      activeSub
                                        ? "bg-surface/80 text-teal-ink"
                                        : "bg-background-soft text-foreground/55"
                                    }`}
                                  >
                                    {completedCount}/{subcategory.serviceCount}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>

                      {!selectedSubcategory && situationTreeLayout && (
                        <motion.div
                          key={`${selectedCategory.id}-overview`}
                          {...sectionMotion}
                          className="mt-3 flex flex-col"
                          aria-labelledby="mobile-situation-heading"
                        >
                          <h2
                            id="mobile-situation-heading"
                            className="text-base font-bold leading-tight tracking-[-0.015em] text-emerald-ink"
                          >
                            {selectedCategory.title}
                          </h2>
                          {selectedCategory.description && (
                            <p className="mt-1.5 text-xs font-normal leading-relaxed text-foreground/70">
                              {selectedCategory.description}
                            </p>
                          )}

                          <MobileServiceTree
                            category={selectedCategory}
                            layout={situationTreeLayout}
                            completedStepIds={completedStepIds}
                            inProgressStepIds={inProgressStepIds}
                            onSelectNode={handleSelectNode}
                          />
                        </motion.div>
                      )}

                      <AnimatePresence initial={false} mode="wait">
                        {selectedSubcategory && treeLayout && (
                          <motion.div
                            key={selectedSubcategory.id}
                            {...sectionMotion}
                            className="mt-2.5 flex flex-col"
                            aria-labelledby="mobile-pathway-heading"
                          >
                            <div className="flex items-center gap-2">
                              <h2
                                id="mobile-pathway-heading"
                                className="min-w-0 truncate text-base font-bold leading-tight tracking-[-0.015em] text-emerald-ink"
                              >
                                {selectedSubcategory.title}
                              </h2>
                              <button
                                type="button"
                                onClick={() =>
                                  setIsMobileInfoOpen((open) => !open)
                                }
                                aria-expanded={isMobileInfoOpen}
                                aria-controls="mobile-path-info"
                                aria-label={
                                  isMobileInfoOpen
                                    ? t("map.navigator.hideInfo")
                                    : t("map.navigator.showInfo")
                                }
                                className={`inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${
                                  isMobileInfoOpen
                                    ? "border-teal-ink/35 bg-background/30 text-teal-ink"
                                    : "border-teal-ink/15 bg-surface text-teal-ink/80 hover:border-teal-ink/30"
                                }`}
                              >
                                <Info
                                  size={ICON_SIZE.sm}
                                  {...ICON_STROKE}
                                  aria-hidden="true"
                                />
                              </button>
                            </div>

                            <AnimatePresence initial={false}>
                              {isMobileInfoOpen && (
                                <motion.div
                                  id="mobile-path-info"
                                  initial={
                                    prefersReducedMotion
                                      ? false
                                      : { opacity: 0, height: 0 }
                                  }
                                  animate={{ opacity: 1, height: "auto" }}
                                  exit={
                                    prefersReducedMotion
                                      ? undefined
                                      : { opacity: 0, height: 0 }
                                  }
                                  transition={{
                                    duration: prefersReducedMotion ? 0 : 0.18,
                                    ease: "easeOut",
                                  }}
                                  className="overflow-hidden"
                                >
                                  <div className="mt-2 rounded-2xl border border-teal-ink/15 bg-surface px-3.5 py-3 shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_4%,transparent)]">
                                    {(selectedCategory.subtitle ||
                                      selectedCategory.description) && (
                                      <div>
                                        <p className="text-[11px] font-semibold tracking-[0.02em] text-teal-ink/80">
                                          {selectedCategory.title}
                                          {selectedCategory.subtitle
                                            ? ` · ${selectedCategory.subtitle}`
                                            : ""}
                                        </p>
                                        {selectedCategory.description && (
                                          <p className="mt-1 text-xs font-normal leading-relaxed text-foreground/70">
                                            {selectedCategory.description}
                                          </p>
                                        )}
                                      </div>
                                    )}
                                    {selectedSubcategory.description && (
                                      <p
                                        className={`text-xs font-normal leading-relaxed text-foreground/80 ${
                                          selectedCategory.subtitle ||
                                          selectedCategory.description
                                            ? "mt-2 border-t border-teal-ink/10 pt-2"
                                            : ""
                                        }`}
                                      >
                                        {selectedSubcategory.description}
                                      </p>
                                    )}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>

                            <StatusLegend
                              counts={pathwayStatusCounts}
                              className="mb-2.5 mt-2 gap-1.5"
                            />

                            <MobileServiceTree
                              category={selectedSubcategory}
                              layout={treeLayout}
                              completedStepIds={completedStepIds}
                              inProgressStepIds={inProgressStepIds}
                              onSelectNode={handleSelectNode}
                            />

                            <p className="mt-2.5 text-xs font-medium text-foreground/60">
                              {t("map.navigator.tapStepHint")}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </>
                  ) : (
                    <EmptyCategory
                      title={selectedCategory.title}
                      className="mt-4"
                    />
                  )}
                </motion.section>
              )}
            </AnimatePresence>
          </div>

          {isMobile && (
            <ServiceDetailsOverlay
              highlightWords={highlightWords}
              categoryTitle={
                selectedSubcategory?.title ?? selectedCategory?.title ?? ""
              }
              categoryDocuments={selectedCategory?.documents}
              isMobile={isMobile}
              node={resolvedSelectedNode}
              status={selectedStatus}
              isLoadingDetails={isLoadingDetails}
              detailsError={detailsError}
              isAuthenticated={isAuthenticated}
              onRetryDetails={() => {
                setDetailsErrorState(null);
                setDetailsRetryKey((key) => key + 1);
              }}
              onClose={() => setSelectedNodeId(null)}
              onChangeStepStatus={changeStepStatus}
            />
          )}
        </>
      )}
      </main>
    </div>
  );
}

function EmptyCategory({
  title,
  className = "",
}: {
  title: string;
  className?: string;
}) {
  const { t } = useTranslation();

  return (
    <div
      className={`rounded-3xl border border-teal-ink/15 bg-surface p-6 shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_4%,transparent),0_12px_32px_-12px_color-mix(in_srgb,var(--shadow-ink)_8%,transparent)] ${className}`}
    >
      <p className="text-xs font-semibold tracking-[0.04em] text-teal-ink/80">
        {t("map.navigator.emptyTitle")}
      </p>
      <p className="mt-1.5 text-[15px] font-normal leading-relaxed text-foreground/75">
        {t("map.navigator.emptyText", { title })}
      </p>
    </div>
  );
}

function LandingPage({
  categories,
  onSelectCategory,
}: {
  categories: readonly ServiceCategory[];
  onSelectCategory: (categoryId: string) => void;
}) {
  const { t } = useTranslation();
  const positions = [
    "left-1/2 top-0 -translate-x-1/2",
    "left-0 top-1/4 -translate-y-1/2",
    "right-0 top-1/4 -translate-y-1/2",
    "left-[5%] bottom-[8%]",
    "right-[5%] bottom-[8%]",
  ] as const;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <section
        aria-labelledby="life-situations-heading"
        className="flex-1 rounded-3xl border border-teal-ink/15 bg-surface px-4 py-8 shadow-[0_1px_2px_color-mix(in_srgb,var(--shadow-ink)_4%,transparent),0_12px_32px_-12px_color-mix(in_srgb,var(--shadow-ink)_8%,transparent)] sm:px-8 sm:py-10"
      >
        <div className="mx-auto max-w-4xl">
          <div className="relative mx-auto mt-8 hidden min-h-[560px] max-w-3xl md:block">
            <div className="absolute left-1/2 top-1/2 z-10 flex h-[30rem] w-[30rem] -translate-x-1/2 -translate-y-1/2 items-center justify-center">
              <img
                src="/kompi-search.webp"
                alt={t("settings.kompi.alt")}
                className="h-[28rem] w-[28rem] object-contain drop-shadow-[0_18px_18px_color-mix(in_srgb,var(--shadow-ink)_15%,transparent)]"
              />
            </div>

            {categories.map((category, index) => {
              const Icon = category.icon;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => onSelectCategory(category.id)}
                  className={`absolute z-20 flex min-h-14 max-w-52 items-center gap-2 rounded-xl border border-teal-ink/15 bg-background/20 px-3.5 py-2.5 text-left text-sm font-semibold text-emerald-ink shadow-[0_2px_8px_color-mix(in_srgb,var(--teal-ink)_10%,transparent)] transition-all duration-150 hover:border-teal-ink/30 hover:bg-background/35 hover:shadow-[0_4px_12px_color-mix(in_srgb,var(--teal-ink)_14%,transparent)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink ${positions[index] ?? ""}`}
                >
                  <Icon
                    size={19}
                    strokeWidth={1.75}
                    aria-hidden="true"
                    className="shrink-0 text-teal-ink"
                  />
                  <span lang="de" className="min-w-0 hyphens-auto">
                    {category.title}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 md:hidden">
            {categories.map((category) => {
              const Icon = category.icon;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => onSelectCategory(category.id)}
                  className="flex min-h-14 items-center gap-2 rounded-xl border border-teal-ink/15 bg-background/20 px-3 py-2.5 text-left text-sm font-semibold text-emerald-ink shadow-[0_2px_8px_color-mix(in_srgb,var(--teal-ink)_10%,transparent)] transition-colors duration-150 hover:border-teal-ink/30 hover:bg-background/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
                >
                  <Icon
                    size={18}
                    strokeWidth={1.75}
                    aria-hidden="true"
                    className="shrink-0 text-teal-ink"
                  />
                  <span lang="de" className="min-w-0 hyphens-auto">
                    {category.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

// The hint belongs to the tree field: it is shown whenever a tree is shown.
function TreeHint() {
  const { t } = useTranslation();
  return (
    <p className="pointer-events-none absolute bottom-3 left-3 z-20 flex items-center gap-2 rounded-full border border-teal-ink/10 bg-surface/90 px-3 py-1.5 text-xs font-medium text-foreground/60 backdrop-blur-sm">
      <MousePointerClick
        size={14}
        {...ICON_STROKE}
        aria-hidden="true"
        className="text-teal-ink/70"
      />
      {t("map.navigator.selectStepHint")}
    </p>
  );
}
