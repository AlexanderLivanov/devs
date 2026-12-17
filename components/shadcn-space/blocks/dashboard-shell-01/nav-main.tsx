"use client";

import { ChevronRight } from "lucide-react";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
} from "@/components/ui/sidebar";
import { NavItem } from "@/components/shadcn-space/blocks/dashboard-shell-01/app-sidebar";
import { cn } from "@/lib/utils";
import { usePathname } from "next/navigation";

/* ---------- бейдж «Новое» ---------- */
function NavBadge({ label }: { label: string }) {
  return (
    <span className="ml-auto rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium leading-none text-emerald-600">
      {label}
    </span>
  );
}

export function NavMain({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  const renderItem = (item: NavItem) => {
    // 1. Секция
    if (item.isSection && item.label) {
      return (
        <SidebarGroup key={item.label} className="p-0 pt-5 first:pt-0">
          <SidebarGroupLabel className="p-0 text-xs font-medium uppercase text-sidebar-foreground">
            {item.label}
          </SidebarGroupLabel>
        </SidebarGroup>
      );
    }

    const hasChildren = !!item.children?.length;

    // 2. С детьми → collapsible
    if (hasChildren && item.title) {
      return (
        <SidebarGroup key={item.title} className="p-0">
          <SidebarMenu>
            <Collapsible>
              <SidebarMenuItem>
                <CollapsibleTrigger
                  render={
                    <SidebarMenuButton
                      tooltip={item.title}
                      className={cn(
                        "rounded-xl text-sm px-3 py-2 h-9 cursor-pointer",
                        item.disabled && "opacity-50 cursor-not-allowed",
                      )}
                    >
                      {item.icon && <item.icon size={16} />}
                      <span>{item.title}</span>
                      {item.badge && <NavBadge label={item.badge} />}
                      <ChevronRight className="ml-auto transition-transform duration-200 collapsible/button-[aria-expanded='true']:rotate-90" />
                    </SidebarMenuButton>
                  }
                  className="w-full collapsible/button"
                />
                <CollapsibleContent>
                  <SidebarMenuSub className="me-0 pe-0">
                    {item.children!.map(renderItemSub)}
                  </SidebarMenuSub>
                </CollapsibleContent>
              </SidebarMenuItem>
            </Collapsible>
          </SidebarMenu>
        </SidebarGroup>
      );
    }

    // 3. Обычный пункт (disabled / link)
    if (item.title) {
      if (item.disabled) {
        return (
          <SidebarGroup key={item.title} className="p-0">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Скоро будет доступно"
                  className="rounded-lg text-sm px-3 py-2 h-9 cursor-not-allowed opacity-50 select-none"
                  render={<span aria-disabled="true" />}
                >
                  {item.icon && <item.icon />}
                  <span className="flex-1 text-left">{item.title}</span>
                  {item.badge && <NavBadge label={item.badge} />}
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        );
      }

      const isActive =
        !item.disabled && (item.isActive ?? pathname === item.href);

      return (
        <SidebarGroup key={item.title} className="p-0">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip={item.title}
                className={cn(
                  "rounded-lg text-sm px-3 py-2 h-9",
                  isActive
                    ? "bg-primary hover:bg-primary dark:bg-blue-500 text-white dark:hover:bg-blue-500 hover:text-white"
                    : "",
                )}
                render={<a href={item.href ?? "#"} />}
              >
                {item.icon && <item.icon />}
                <span className="flex-1 text-left">{item.title}</span>
                {item.badge && <NavBadge label={item.badge} />}
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      );
    }
    return null;
  };

  const renderItemSub = (item: NavItem) => {
    const hasChildren = !!item.children?.length;

    if (hasChildren && item.title) {
      return (
        <SidebarMenuSubItem key={item.title}>
          <Collapsible>
            <CollapsibleTrigger className="w-full">
              <SidebarMenuSubButton
                className={cn(
                  "rounded-xl text-sm px-3 py-2 h-9",
                  item.disabled && "opacity-50 cursor-not-allowed",
                )}
              >
                {item.icon && <item.icon />}
                <span>{item.title}</span>
                {item.badge && <NavBadge label={item.badge} />}
                <ChevronRight className="ml-auto transition-transform duration-200 data-[state=open]:rotate-90" />
              </SidebarMenuSubButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub className="me-0 pe-0">
                {item.children!.map(renderItemSub)}
              </SidebarMenuSub>
            </CollapsibleContent>
          </Collapsible>
        </SidebarMenuSubItem>
      );
    }

    if (item.title) {
      return (
        <SidebarMenuSubItem key={item.title} className="w-full">
          <SidebarMenuSubButton
            className={cn("w-full", item.disabled && "opacity-50 cursor-not-allowed")}
            render={
              item.disabled ? (
                <span aria-disabled="true">
                  {item.title}
                  {item.badge && <NavBadge label={item.badge} />}
                </span>
              ) : (
                <a href={item.href ?? "#"}>
                  {item.title}
                  {item.badge && <NavBadge label={item.badge} />}
                </a>
              )
            }
          />
        </SidebarMenuSubItem>
      );
    }
    return null;
  };

  return <>{items.map(renderItem)}</>;
}