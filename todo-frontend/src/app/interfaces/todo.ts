export interface Todo {
    _id: string;
    name: string;
    description: string;
    creation_date: Date;
    end_date: Date;
    done: boolean;
    userLogin?: string;
    notified48h?: boolean;
    notified24h?: boolean;
    lastNotifiedAt?: Date;
}
