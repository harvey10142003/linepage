
export enum ActionType {
  URI = 'uri',
  MESSAGE = 'message',
  RICHMENUSWITCH = 'richmenuswitch'
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RichMenuAction {
  type: ActionType;
  label?: string;
  uri?: string; // For URI type
  text?: string; // For Message type
  richMenuAliasId?: string; // For Rich Menu Switch type
  data?: string; // For Postback or Rich Menu Switch type
}

export interface RichMenuArea {
  id: string;
  bounds: Bounds;
  action: RichMenuAction;
}

export interface RichMenuConfig {
  size: {
    width: number;
    height: number;
  };
  selected: boolean;
  name: string;
  chatBarText: string;
  areas: Array<{
    bounds: Bounds;
    action: any;
  }>;
}

export interface Coordinates {
  x: number;
  y: number;
}

export interface RichMenuDraft {
  id: string;
  name: string;
  aliasId: string; // The ID used for switching to this menu
  chatBarText: string;
  imageUrl: string | null;
  imageFile: File | null;
  imageDimensions: { w: number, h: number };
  areas: RichMenuArea[];
  selectedAreaId: string | null;
}
