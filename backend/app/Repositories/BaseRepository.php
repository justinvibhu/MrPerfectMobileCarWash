<?php

namespace App\Repositories;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

abstract class BaseRepository
{
    public function __construct(protected Model $model) {}

    public function paginate(array $filters = [], array $with = [], array $withCount = [])
    {
        $query = $this->model->newQuery()->with($with)->withCount($withCount);

        if (! empty($filters['search'])) {
            $this->applySearch($query, $filters['search']);
        }

        return $query->latest()->paginate((int) ($filters['per_page'] ?? 10));
    }

    public function create(array $data): Model
    {
        return $this->model->newQuery()->create($data);
    }

    public function update(Model $model, array $data): Model
    {
        $model->update($data);

        return $model->refresh();
    }

    public function delete(Model $model): void
    {
        $model->delete();
    }

    protected function applySearch(Builder $query, string $search): void
    {
        $query->where('name', 'like', "%{$search}%");
    }
}
