import type {
  ClientSession,
  HydratedDocument,
  QueryFilter,
} from "mongoose";
import type { Model } from "mongoose";

export default class BaseRepo<T> {
  protected readonly model: Model<T>;

  constructor(model: Model<T>) {
    this.model = model;
  }

  create(
    data: Partial<T>,
    session?: ClientSession | null,
  ): Promise<HydratedDocument<T>> {
    const document = new this.model(data);
    return (
      session ? document.save({ session }) : document.save()
    ) as Promise<HydratedDocument<T>>;
  }

  findAll() {
    return this.model.find();
  }

  findById(id: string, session?: ClientSession | null) {
    const query = this.model.findById(id);
    return session ? query.session(session) : query;
  }

  findOne(filter: Partial<T>) {
    return this.model.findOne(filter);
  }

  updateById(
    id: string,
    data?: Partial<T>,
    session?: ClientSession | null,
  ) {
    return this.model.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
      ...(session ? { session } : {}),
    });
  }

  deleteById(id: string, session?: ClientSession | null) {
    return session
      ? this.model.findByIdAndDelete(id, { session })
      : this.model.findByIdAndDelete(id);
  }

  async exists(filter: QueryFilter<T>, session?: ClientSession | null) {
    const query = this.model.exists(filter);
    if (session) {
      query.session(session);
    }
    return Boolean(await query);
  }
}
